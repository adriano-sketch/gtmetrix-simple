import { NextRequest, NextResponse } from "next/server";

const GTMETRIX_API_BASE = "https://gtmetrix.com/api/2.0/tests";
const GTMETRIX_REPORTS_BASE = "https://gtmetrix.com/api/2.0/reports";
const POLL_INTERVAL_MS = 5000;
const TIMEOUT_MS = 120000;

export async function POST(request: NextRequest) {
  try {
    const { email, url } = await request.json();

    if (!email || !url) {
      return NextResponse.json(
        { error: "Email e URL são obrigatórios." },
        { status: 400 }
      );
    }

    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "URL inválida. Use http ou https." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GTMETRIX_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API key não configurada." },
        { status: 500 }
      );
    }

    const authHeader = `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;
    const testId = await startTest(url, authHeader);
    const resultData = await pollForResults(testId, authHeader);

    return NextResponse.json({
      result: resultData,
      url
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao analisar site.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function startTest(url: string, authHeader: string) {
  const response = await fetch(GTMETRIX_API_BASE, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/vnd.api+json"
    },
    body: JSON.stringify({
      data: {
        type: "test",
        attributes: {
          url
        }
      }
    })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail =
      payload?.errors?.[0]?.detail ||
      payload?.error ||
      `Erro ao iniciar teste (${response.status}).`;
    throw new Error(detail);
  }

  const testId =
    payload?.data?.id || payload?.test_id || payload?.id || payload?.data?.test_id;

  if (!testId) {
    throw new Error("Resposta inesperada do GTmetrix ao iniciar teste.");
  }

  return testId as string;
}

async function pollForResults(testId: string, authHeader: string) {
  const startedAt = Date.now();
  const pollUrl = `${GTMETRIX_API_BASE}/${testId}`;

  while (Date.now() - startedAt <= TIMEOUT_MS) {
    const response = await fetch(pollUrl, {
      headers: { Authorization: authHeader }
    });

    const payload = await response.json().catch(() => ({}));
    
    // Se recebeu um report diretamente, extrair os dados
    if (payload?.data?.type === "report") {
      console.log("Recebeu report diretamente!");
      return extractResults(payload);
    }

    const status = payload?.data?.attributes?.state;

    if (status === "completed") {
      const reportId = payload?.data?.attributes?.report;
      if (!reportId) {
        throw new Error("Report ID não encontrado");
      }
      const reportResponse = await fetch(
        `https://gtmetrix.com/api/2.0/reports/${reportId}`,
        { headers: { Authorization: authHeader } }
      );
      const reportPayload = await reportResponse.json();
      return extractResults(reportPayload);
    }

    if (status === "error" || status === "failed") {
      throw new Error("GTmetrix retornou erro no teste.");
    }

    await wait(POLL_INTERVAL_MS);
  }

  throw new Error("Tempo máximo atingido.");
}

function extractResults(payload: any) {
  console.log(
    "Extraindo dados do payload:",
    JSON.stringify(payload?.data?.attributes, null, 2)
  );
  const source =
    payload?.data?.attributes?.results ||
    payload?.data?.attributes ||
    payload?.results ||
    payload;

  const result = {
    grade: String(source?.gtmetrix_grade ?? source?.grade ?? "—").toUpperCase(),
    performanceScore: normalizeScore(source?.performance_score),
    structureScore: normalizeScore(source?.structure_score),
    totalPageSize: toNumber(source?.page_bytes),
    totalRequests: toNumber(source?.page_requests),
    fullyLoadedTime: toNumber(source?.fully_loaded_time),
    timeToFirstByte: toNumber(source?.time_to_first_byte),
    largestContentfulPaint: toNumber(source?.largest_contentful_paint),
    totalBlockingTime: toNumber(source?.total_blocking_time),
    cumulativeLayoutShift: toNumber(source?.cumulative_layout_shift)
  };

  console.log("Dados extraídos:", JSON.stringify(result, null, 2));
  return result;
}

function normalizeScore(value: unknown) {
  const numeric = toNumber(value);
  if (!Number.isFinite(numeric)) return 0;
  if (numeric <= 1) return Math.round(numeric * 100);
  return Math.round(numeric);
}

function toNumber(value: unknown) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

"use client";

import { useMemo, useState } from "react";

type GtmetrixResult = {
  grade: string;
  performanceScore: number;
  structureScore: number;
  totalPageSize: number;
  totalRequests: number;
  fullyLoadedTime: number;
  timeToFirstByte: number;
  largestContentfulPaint: number;
  totalBlockingTime: number;
  cumulativeLayoutShift: number;
};

type ApiResponse = {
  result: GtmetrixResult;
  url: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function HomePage() {
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);

  const gradeColor = useMemo(
    () => getGradeColor(data?.result.grade),
    [data?.result.grade]
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setData(null);

    if (!EMAIL_REGEX.test(email)) {
      setError("Digite um email válido.");
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      setError("Digite uma URL válida com http ou https.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, url })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Não foi possível analisar.");
      }

      setData(payload as ApiResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro inesperado no servidor."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-12">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-400">
          GTmetrix
        </p>
        <h1 className="text-3xl font-semibold text-white md:text-4xl">
          Análise simples de performance
        </h1>
        <p className="text-slate-300">
          Informe um email e a URL para ver os scores e métricas do GTmetrix.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
        <form
          className="grid gap-4 md:grid-cols-[1fr_2fr_auto]"
          onSubmit={handleSubmit}
        >
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Email
            <input
              type="email"
              name="email"
              placeholder="voce@exemplo.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-0 focus:border-cyan-500"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-slate-300">
            URL
            <input
              type="url"
              name="url"
              placeholder="https://seusite.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-0 focus:border-cyan-500"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-auto flex h-11 items-center justify-center rounded-lg bg-cyan-500 px-6 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
          >
            {loading ? "Analisando..." : "Analisar"}
          </button>
        </form>

        {error ? (
          <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}
      </section>

      {data ? (
        <>
          <section className="grid gap-6 md:grid-cols-[1.2fr_2fr]">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="text-sm uppercase tracking-[0.2em] text-slate-400">
                GTmetrix Grade
              </div>
              <div className="mt-6 flex items-center gap-6">
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-2xl text-5xl font-bold ${gradeColor}`}
                >
                  {data.result.grade}
                </div>
                <div>
                  <p className="text-lg font-semibold text-white">
                    Resultado geral
                  </p>
                  <p className="text-sm text-slate-400">
                    Baseado no relatório do GTmetrix para {data.url}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <ScoreCard
                label="Performance"
                value={data.result.performanceScore}
              />
              <ScoreCard
                label="Structure"
                value={data.result.structureScore}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-semibold text-white">
              Métricas principais
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-800">
                  <MetricRow
                    label="Total Page Size"
                    value={formatBytes(data.result.totalPageSize)}
                  />
                  <MetricRow
                    label="Total Requests"
                    value={formatNumber(data.result.totalRequests)}
                  />
                  <MetricRow
                    label="Fully Loaded Time"
                    value={formatDuration(data.result.fullyLoadedTime)}
                  />
                  <MetricRow
                    label="Time to First Byte (TTFB)"
                    value={formatDuration(data.result.timeToFirstByte)}
                  />
                  <MetricRow
                    label="Largest Contentful Paint"
                    value={formatDuration(data.result.largestContentfulPaint)}
                  />
                  <MetricRow
                    label="Total Blocking Time"
                    value={formatDuration(data.result.totalBlockingTime)}
                  />
                  <MetricRow
                    label="Cumulative Layout Shift"
                    value={formatDecimal(data.result.cumulativeLayoutShift)}
                  />
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-800 p-10 text-center text-slate-400">
          Faça uma análise para ver os resultados aqui.
        </section>
      )}
    </main>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <p className="text-sm uppercase tracking-[0.2em] text-slate-400">
        {label}
      </p>
      <div className="mt-4 flex items-end justify-between">
        <span className="text-4xl font-semibold text-white">
          {formatScore(value)}
        </span>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-cyan-300">
          0-100
        </span>
      </div>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="bg-slate-950/40">
      <td className="px-4 py-3 text-slate-400">{label}</td>
      <td className="px-4 py-3 text-right font-semibold text-slate-100">
        {value}
      </td>
    </tr>
  );
}

function getGradeColor(grade?: string) {
  const normalized = grade?.toUpperCase() ?? "";
  if (normalized === "A" || normalized === "B") {
    return "bg-emerald-500/20 text-emerald-300";
  }
  if (normalized === "C") {
    return "bg-yellow-500/20 text-yellow-300";
  }
  if (normalized === "D") {
    return "bg-orange-500/20 text-orange-300";
  }
  if (normalized === "E" || normalized === "F") {
    return "bg-red-500/20 text-red-300";
  }
  return "bg-slate-800 text-slate-200";
}

function formatScore(value: number) {
  if (!Number.isFinite(value)) return "—";
  return Math.round(value).toString();
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("pt-BR");
}

function formatDecimal(value: number) {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(2);
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function formatDuration(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

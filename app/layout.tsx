import "./globals.css";

export const metadata = {
  title: "GTmetrix Simple",
  description: "Análise simples de performance com GTmetrix."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        {children}
      </body>
    </html>
  );
}

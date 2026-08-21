import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agendai — Agenda online sem trabalho braçal",
  description:
    "Sistema de agendamentos para nail designers, lash designers, barbeiros e profissionais autônomos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

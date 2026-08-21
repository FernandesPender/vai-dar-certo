import Link from "next/link";
import { Calendar, Zap, Lock } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--cream)" }}>
      <header className="flex items-center justify-between px-6 py-6 max-w-5xl mx-auto">
        <span className="font-display text-xl">Agendai</span>
        <Link
          href="/entrar"
          className="px-5 py-2.5 rounded-full text-white text-sm font-medium"
          style={{ background: "var(--accent)" }}
        >
          Entrar
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-6 pt-16 pb-24 text-center">
        <h1 className="text-4xl md:text-5xl mb-5 leading-tight">
          Sua agenda online,
          <br />
          sem trabalho braçal.
        </h1>
        <p className="text-lg mb-10" style={{ color: "var(--clay)" }}>
          Feito para nail designers, lash designers, barbeiros e profissionais autônomos.
          Seus clientes agendam sozinhos, direto no seu Google Calendar.
        </p>
        <Link
          href="/entrar"
          className="inline-block px-8 py-4 rounded-full text-white font-medium text-lg"
          style={{ background: "var(--accent)" }}
        >
          Criar minha agenda grátis
        </Link>

        <div className="grid md:grid-cols-3 gap-5 mt-20 text-left">
          <Feature icon={Calendar} title="Zero conflito de horário" text="Sincronizado em tempo real com seu Google Calendar." />
          <Feature icon={Zap} title="Cliente agenda sozinho" text="Link próprio, 3 passos, aviso automático no WhatsApp." />
          <Feature icon={Lock} title="Sem burocracia" text="Assinatura simples, acesso liberado automaticamente." />
        </div>
      </main>
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="p-5 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
      <Icon size={20} style={{ color: "var(--accent)" }} />
      <h3 className="font-medium mt-3 mb-1">{title}</h3>
      <p className="text-sm" style={{ color: "var(--clay)" }}>{text}</p>
    </div>
  );
}

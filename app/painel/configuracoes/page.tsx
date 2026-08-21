"use client";

import { useEffect, useState } from "react";
import { PainelNav } from "@/components/PainelNav";
import { Loader2, Copy, Check, AlertCircle } from "lucide-react";

type Settings = {
  businessName: string;
  whatsapp: string;
  accentColor: string;
  slug: string;
  plan: "solo" | "equipe" | "ilimitado";
  subscriptionStatus: "active" | "past_due" | "canceled" | "trialing";
};

const PLAN_LABELS: Record<string, string> = {
  solo: "Solo — R$ 9,90/mês",
  equipe: "Equipe — R$ 19,90/mês",
  ilimitado: "Ilimitado — R$ 29,90/mês",
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: "Assinatura ativa", color: "var(--success)" },
  trialing: { label: "Período de teste", color: "var(--clay)" },
  past_due: { label: "Pagamento pendente", color: "var(--accent)" },
  canceled: { label: "Assinatura cancelada", color: "var(--accent)" },
};

export default function ConfiguracoesPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [accentColor, setAccentColor] = useState("#E85D75");

  useEffect(() => {
    fetch("/api/professional/settings")
      .then((r) => r.json())
      .then((d: Settings) => {
        setSettings(d);
        setBusinessName(d.businessName ?? "");
        setWhatsapp(d.whatsapp ?? "");
        setAccentColor(d.accentColor ?? "#E85D75");
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    await fetch("/api/professional/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessName, whatsapp, accentColor }),
    });
    setSaving(false);
  }

  function copyLink() {
    if (!settings) return;
    navigator.clipboard.writeText(`${window.location.origin}/${settings.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!settings) {
    return (
      <div className="flex min-h-screen" style={{ background: "var(--cream)" }}>
        <PainelNav />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
        </main>
      </div>
    );
  }

  const status = STATUS_LABELS[settings.subscriptionStatus];

  return (
    <div className="flex min-h-screen" style={{ background: "var(--cream)" }}>
      <PainelNav />

      <main className="flex-1 px-6 py-8 pb-24 md:pb-8 max-w-2xl">
        <h1 className="text-2xl mb-6">Ajustes</h1>

        {/* Link público */}
        <div className="mb-6 p-4 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
          <label className="text-sm font-medium block mb-2">Seu link de agendamento</label>
          <div className="flex items-center gap-2">
            <div className="flex-1 p-3 rounded-xl font-mono text-sm truncate" style={{ background: "var(--cream)" }}>
              agendai.com/{settings.slug}
            </div>
            <button onClick={copyLink} className="p-3 rounded-xl border shrink-0" style={{ borderColor: "var(--line)" }}>
              {copied ? <Check size={16} style={{ color: "var(--success)" }} /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        {/* Status da assinatura */}
        <div className="mb-6 p-4 rounded-2xl border bg-white flex items-center justify-between" style={{ borderColor: "var(--line)" }}>
          <div>
            <div className="text-sm" style={{ color: "var(--clay)" }}>Plano atual</div>
            <div className="font-medium">{PLAN_LABELS[settings.plan]}</div>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-medium" style={{ color: status.color }}>
            {settings.subscriptionStatus !== "active" && settings.subscriptionStatus !== "trialing" && (
              <AlertCircle size={14} />
            )}
            {status.label}
          </div>
        </div>

        {settings.subscriptionStatus === "past_due" || settings.subscriptionStatus === "canceled" ? (
          <div className="mb-6 p-4 rounded-2xl text-sm" style={{ background: "var(--accent-soft)", color: "var(--ink)" }}>
            Sua página pública está temporariamente indisponível para novos clientes até a
            regularização do pagamento na Kiwify.
          </div>
        ) : null}

        {/* Dados do negócio */}
        <div className="p-4 rounded-2xl border bg-white flex flex-col gap-4" style={{ borderColor: "var(--line)" }}>
          <div>
            <label className="text-sm font-medium block mb-1.5">Nome do negócio</label>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full p-3 rounded-xl border outline-none"
              style={{ borderColor: "var(--line)" }}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">WhatsApp para receber avisos</label>
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="Ex: 11987654321"
              className="w-full p-3 rounded-xl border outline-none"
              style={{ borderColor: "var(--line)" }}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5">Cor da sua vitrine</label>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-16 h-11 rounded-xl border cursor-pointer"
              style={{ borderColor: "var(--line)" }}
            />
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="py-3 rounded-full text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "var(--accent)" }}
          >
            {saving && <Loader2 className="animate-spin" size={16} />}
            Salvar ajustes
          </button>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Loader2, TrendingUp, Users, CalendarCheck, AlertCircle } from "lucide-react";

type Metrics = {
  totals: { professionals: number; active: number; trialing: number; pastDue: number; canceled: number };
  mrrCents: number;
  bookingsLast30d: number;
  recentProfessionals: {
    businessName: string;
    email: string;
    plan: string;
    status: string;
    createdAt: string;
  }[];
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const STATUS_COLORS: Record<string, string> = {
  active: "var(--success)",
  trialing: "var(--clay)",
  past_due: "var(--accent)",
  canceled: "var(--accent)",
};

export default function AdminPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/metrics")
      .then(async (r) => {
        if (!r.ok) {
          const j = await r.json();
          throw new Error(j.error ?? "Erro");
        }
        return r.json();
      })
      .then(setMetrics)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--cream)" }}>
        <p style={{ color: "var(--clay)" }}>{error}</p>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--cream)" }}>
        <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: "var(--cream)" }}>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl mb-1">Painel Admin</h1>
        <p className="text-sm mb-8" style={{ color: "var(--clay)" }}>
          Monitoramento apenas — acesso é liberado e bloqueado automaticamente pelo webhook da Kiwify.
        </p>

        {/* Cards de métricas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <MetricCard icon={TrendingUp} label="MRR" value={formatPrice(metrics.mrrCents)} />
          <MetricCard icon={Users} label="Profissionais" value={String(metrics.totals.professionals)} />
          <MetricCard icon={CalendarCheck} label="Agendamentos (30d)" value={String(metrics.bookingsLast30d)} />
          <MetricCard
            icon={AlertCircle}
            label="Pagamento pendente"
            value={String(metrics.totals.pastDue)}
            warn={metrics.totals.pastDue > 0}
          />
        </div>

        {/* Status breakdown */}
        <div className="mb-8 p-4 rounded-2xl border bg-white flex gap-6 flex-wrap" style={{ borderColor: "var(--line)" }}>
          {[
            { label: "Ativas", value: metrics.totals.active, key: "active" },
            { label: "Em teste", value: metrics.totals.trialing, key: "trialing" },
            { label: "Pendentes", value: metrics.totals.pastDue, key: "past_due" },
            { label: "Canceladas", value: metrics.totals.canceled, key: "canceled" },
          ].map((s) => (
            <div key={s.key} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[s.key] }} />
              <span className="text-sm">{s.label}</span>
              <span className="font-mono text-sm font-medium">{s.value}</span>
            </div>
          ))}
        </div>

        {/* Lista recente */}
        <h2 className="text-lg mb-3">Cadastros recentes</h2>
        <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: "var(--line)" }}>
          {metrics.recentProfessionals.map((p, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-4"
              style={{ borderBottom: i < metrics.recentProfessionals.length - 1 ? "1px solid var(--line)" : "none" }}
            >
              <div>
                <div className="font-medium text-sm">{p.businessName}</div>
                <div className="text-xs" style={{ color: "var(--clay)" }}>{p.email}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono" style={{ color: "var(--clay)" }}>{p.plan}</span>
                <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: STATUS_COLORS[p.status] }}>
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_COLORS[p.status] }} />
                  {p.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  warn,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <div className="p-4 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
      <Icon size={16} style={{ color: warn ? "var(--accent)" : "var(--clay)" }} />
      <div className="text-xl font-mono mt-2" style={{ color: warn ? "var(--accent)" : "var(--ink)" }}>
        {value}
      </div>
      <div className="text-xs mt-0.5" style={{ color: "var(--clay)" }}>{label}</div>
    </div>
  );
}

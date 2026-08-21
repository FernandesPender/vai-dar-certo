"use client";

import { useEffect, useState, use } from "react";
import { Loader2, XCircle, CheckCircle2 } from "lucide-react";

export default function CancelPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [booking, setBooking] = useState<{ clientName: string; startsAt: string; status: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetch(`/api/booking/cancel/${token}`)
      .then((r) => r.json())
      .then(setBooking)
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCancel() {
    setCanceling(true);
    await fetch(`/api/booking/cancel/${token}`, { method: "POST" });
    setDone(true);
    setCanceling(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "var(--cream)" }}>
      <div className="max-w-sm w-full text-center">
        {loading ? (
          <Loader2 className="animate-spin mx-auto" size={24} style={{ color: "var(--clay)" }} />
        ) : !booking ? (
          <p style={{ color: "var(--clay)" }}>Agendamento não encontrado.</p>
        ) : done || booking.status === "canceled" ? (
          <>
            <CheckCircle2 className="mx-auto mb-4" size={40} style={{ color: "var(--success)" }} />
            <h1 className="text-xl mb-2">Agendamento cancelado</h1>
            <p style={{ color: "var(--clay)" }}>Seu horário foi liberado com sucesso.</p>
          </>
        ) : (
          <>
            <h1 className="text-xl mb-2">Cancelar agendamento?</h1>
            <p className="mb-6" style={{ color: "var(--clay)" }}>
              {booking.clientName} —{" "}
              {new Date(booking.startsAt).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" })}
            </p>
            <button
              onClick={handleCancel}
              disabled={canceling}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-medium disabled:opacity-50"
              style={{ background: "var(--accent)" }}
            >
              {canceling ? <Loader2 className="animate-spin" size={18} /> : <XCircle size={18} />}
              Sim, cancelar
            </button>
          </>
        )}
      </div>
    </div>
  );
}

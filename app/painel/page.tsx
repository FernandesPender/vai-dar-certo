"use client";

import { useEffect, useState } from "react";
import { PainelNav } from "@/components/PainelNav";
import { Clock, User, Loader2, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";

type BookingRow = {
  id: string;
  clientName: string;
  clientWhatsapp: string;
  startsAt: string;
  endsAt: string;
  status: string;
  memberName: string | null;
  serviceName: string | null;
};

function formatDateLabel(date: Date) {
  return date.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
}

export default function PainelPage() {
  const [date, setDate] = useState(new Date());
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/professional/bookings?date=${date.toISOString()}`)
      .then((r) => r.json())
      .then((d) => setBookings(d.bookings ?? []))
      .finally(() => setLoading(false));
  }, [date]);

  function shiftDay(delta: number) {
    setDate((d) => new Date(d.getTime() + delta * 24 * 60 * 60 * 1000));
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--cream)" }}>
      <PainelNav />

      <main className="flex-1 px-6 py-8 pb-24 md:pb-8 max-w-2xl">
        <h1 className="text-2xl mb-1">Sua agenda</h1>
        <p className="text-sm mb-6" style={{ color: "var(--clay)" }}>
          Todos os horários confirmados aparecem aqui automaticamente.
        </p>

        <div className="flex items-center justify-between mb-6 bg-white rounded-2xl border p-3" style={{ borderColor: "var(--line)" }}>
          <button onClick={() => shiftDay(-1)} className="p-2 rounded-lg hover:bg-black/5">
            <ChevronLeft size={18} />
          </button>
          <span className="capitalize font-medium text-sm">{formatDateLabel(date)}</span>
          <button onClick={() => shiftDay(1)} className="p-2 rounded-lg hover:bg-black/5">
            <ChevronRight size={18} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
            <p style={{ color: "var(--clay)" }}>Nenhum agendamento para este dia.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl border bg-white flex items-center gap-4"
                style={{
                  borderColor: "var(--line)",
                  opacity: b.status === "canceled" ? 0.5 : 1,
                }}
              >
                <div className="font-mono text-sm shrink-0 w-14" style={{ color: "var(--accent)" }}>
                  {new Date(b.startsAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{b.clientName}</div>
                  <div className="text-sm flex items-center gap-3 mt-0.5" style={{ color: "var(--clay)" }}>
                    <span className="flex items-center gap-1">
                      <Clock size={13} /> {b.serviceName ?? "Serviço"}
                    </span>
                    <span className="flex items-center gap-1">
                      <User size={13} /> {b.memberName ?? "—"}
                    </span>
                  </div>
                </div>
                {b.status === "canceled" && (
                  <span className="flex items-center gap-1 text-xs shrink-0" style={{ color: "var(--accent)" }}>
                    <AlertTriangle size={13} /> Cancelado
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

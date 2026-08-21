"use client";

import { useEffect, useState, use } from "react";
import { Calendar, Clock, ChevronLeft, MessageCircle, Check, Loader2 } from "lucide-react";

type ServiceItem = { id: string; name: string; durationMinutes: number; priceCents: number };
type TeamMember = { id: string; name: string; photoUrl: string | null };
type VitrineData = {
  available: boolean;
  businessName: string;
  logoUrl?: string | null;
  accentColor?: string;
  reason?: string;
  teamMembers?: TeamMember[];
  services?: ServiceItem[];
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function BookingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);

  const [data, setData] = useState<VitrineData | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [slots, setSlots] = useState<{ start: string; end: string }[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [clientName, setClientName] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ whatsappUrl: string; cancelUrl: string } | null>(null);

  useEffect(() => {
    fetch(`/api/booking/${slug}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ available: false, businessName: "", reason: "Erro ao carregar." }));
  }, [slug]);

  useEffect(() => {
    if (step !== 3 || !selectedService || !selectedMember) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    fetch(
      `/api/booking/${slug}/slots?teamMemberId=${selectedMember.id}&serviceId=${selectedService.id}&date=${selectedDate}`
    )
      .then((r) => r.json())
      .then((d) => setSlots(d.slots ?? []))
      .finally(() => setLoadingSlots(false));
  }, [step, selectedDate, selectedService, selectedMember, slug]);

  async function handleConfirm() {
    if (!selectedSlot || !selectedService || !selectedMember || !clientName || !clientWhatsapp) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const res = await fetch(`/api/booking/${slug}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamMemberId: selectedMember.id,
          serviceId: selectedService.id,
          start: selectedSlot,
          clientName,
          clientWhatsapp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setConfirmError(json.error ?? "Erro ao confirmar agendamento.");
        return;
      }
      setConfirmed(json);
    } catch {
      setConfirmError("Erro de conexão. Tente novamente.");
    } finally {
      setConfirming(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--cream)" }}>
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--clay)" }} />
      </div>
    );
  }

  if (!data.available) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "var(--cream)" }}>
        <div className="max-w-sm text-center">
          <h1 className="text-2xl mb-3" style={{ color: "var(--ink)" }}>
            {data.businessName || "Agenda indisponível"}
          </h1>
          <p style={{ color: "var(--clay)" }}>{data.reason ?? "Esta página não está disponível no momento."}</p>
        </div>
      </div>
    );
  }

  const accent = data.accentColor || "#E8483A";

  if (confirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "var(--cream)" }}>
        <div className="max-w-sm w-full text-center">
          <div
            className="w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center"
            style={{ background: accent }}
          >
            <Check color="white" size={28} />
          </div>
          <h1 className="text-2xl mb-2">Agendamento confirmado!</h1>
          <p className="mb-8" style={{ color: "var(--clay)" }}>
            Avise {data.businessName} pelo WhatsApp para garantir seu horário.
          </p>
          <a
            href={confirmed.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-medium"
            style={{ background: "#25D366" }}
          >
            <MessageCircle size={20} />
            Avisar no WhatsApp
          </a>
          <p className="mt-6 text-sm">
            <a href={confirmed.cancelUrl} className="underline" style={{ color: "var(--clay)" }}>
              Precisa cancelar? Clique aqui
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--cream)" }}>
      {/* Header */}
      <header className="pt-10 pb-6 px-6 text-center border-b" style={{ borderColor: "var(--line)" }}>
        {data.logoUrl && (
          <img src={data.logoUrl} alt={data.businessName} className="w-14 h-14 rounded-full mx-auto mb-3 object-cover" />
        )}
        <h1 className="text-2xl">{data.businessName}</h1>
        <p className="text-sm mt-1" style={{ color: "var(--clay)" }}>Agende seu horário em poucos passos</p>
      </header>

      {/* Progress */}
      <div className="flex justify-center gap-2 mt-6 mb-8">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-1.5 rounded-full transition-all"
            style={{
              width: step === n ? 28 : 8,
              background: step >= n ? accent : "var(--line)",
            }}
          />
        ))}
      </div>

      <div className="max-w-md mx-auto px-6">
        {/* Passo 1: Serviço */}
        {step === 1 && (
          <div>
            <h2 className="text-lg mb-4">Escolha o serviço</h2>
            <div className="flex flex-col gap-3">
              {(data.services ?? []).map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedService(s);
                    setStep(2);
                  }}
                  className="w-full text-left p-4 rounded-2xl border bg-white hover:shadow-md transition-shadow flex justify-between items-center"
                  style={{ borderColor: "var(--line)" }}
                >
                  <div>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-sm flex items-center gap-1 mt-1" style={{ color: "var(--clay)" }}>
                      <Clock size={14} /> {s.durationMinutes} min
                    </div>
                  </div>
                  <div className="font-mono text-sm" style={{ color: accent }}>
                    {formatPrice(s.priceCents)}
                  </div>
                </button>
              ))}
              {(data.services ?? []).length === 0 && (
                <p style={{ color: "var(--clay)" }}>Nenhum serviço cadastrado ainda.</p>
              )}
            </div>
          </div>
        )}

        {/* Passo 2: Profissional */}
        {step === 2 && (
          <div>
            <button onClick={() => setStep(1)} className="flex items-center gap-1 text-sm mb-4" style={{ color: "var(--clay)" }}>
              <ChevronLeft size={16} /> Voltar
            </button>
            <h2 className="text-lg mb-4">Escolha o profissional</h2>
            <div className="flex flex-col gap-3">
              {(data.teamMembers ?? []).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedMember(m);
                    setStep(3);
                  }}
                  className="w-full text-left p-4 rounded-2xl border bg-white hover:shadow-md transition-shadow flex items-center gap-3"
                  style={{ borderColor: "var(--line)" }}
                >
                  {m.photoUrl ? (
                    <img src={m.photoUrl} alt={m.name} className="w-11 h-11 rounded-full object-cover" />
                  ) : (
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-white font-medium"
                      style={{ background: accent }}
                    >
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-medium">{m.name}</span>
                </button>
              ))}
              {(data.teamMembers ?? []).length === 0 && (
                <p style={{ color: "var(--clay)" }}>Nenhum profissional disponível.</p>
              )}
            </div>
          </div>
        )}

        {/* Passo 3: Data, horário e confirmação */}
        {step === 3 && (
          <div>
            <button onClick={() => setStep(2)} className="flex items-center gap-1 text-sm mb-4" style={{ color: "var(--clay)" }}>
              <ChevronLeft size={16} /> Voltar
            </button>
            <h2 className="text-lg mb-4">Escolha data e horário</h2>

            <div className="flex items-center gap-2 mb-5 p-3 rounded-xl bg-white border" style={{ borderColor: "var(--line)" }}>
              <Calendar size={18} style={{ color: "var(--clay)" }} />
              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="flex-1 outline-none bg-transparent"
              />
            </div>

            {loadingSlots ? (
              <div className="flex justify-center py-8">
                <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
              </div>
            ) : slots.length === 0 ? (
              <p className="text-center py-8" style={{ color: "var(--clay)" }}>
                Nenhum horário livre neste dia. Tente outra data.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 mb-6">
                {slots.map((s) => {
                  const time = new Date(s.start).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const isSelected = selectedSlot === s.start;
                  return (
                    <button
                      key={s.start}
                      onClick={() => setSelectedSlot(s.start)}
                      className="py-2.5 rounded-xl border text-sm font-mono transition-colors"
                      style={{
                        borderColor: isSelected ? accent : "var(--line)",
                        background: isSelected ? accent : "white",
                        color: isSelected ? "white" : "var(--ink)",
                      }}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedSlot && (
              <div className="flex flex-col gap-3 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
                <input
                  type="text"
                  placeholder="Seu nome"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="p-3 rounded-xl border bg-white outline-none mt-4"
                  style={{ borderColor: "var(--line)" }}
                />
                <input
                  type="tel"
                  placeholder="Seu WhatsApp (com DDD)"
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  className="p-3 rounded-xl border bg-white outline-none"
                  style={{ borderColor: "var(--line)" }}
                />
                {confirmError && <p className="text-sm text-red-600">{confirmError}</p>}
                <button
                  onClick={handleConfirm}
                  disabled={confirming || !clientName || !clientWhatsapp}
                  className="w-full py-3.5 rounded-full text-white font-medium mt-2 disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: accent }}
                >
                  {confirming && <Loader2 className="animate-spin" size={18} />}
                  Confirmar agendamento
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

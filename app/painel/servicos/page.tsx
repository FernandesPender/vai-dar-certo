"use client";

import { useEffect, useState } from "react";
import { PainelNav } from "@/components/PainelNav";
import { Plus, Clock, Loader2, X } from "lucide-react";

type Service = { id: string; name: string; durationMinutes: number; priceCents: number };

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function ServicosPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [duration, setDuration] = useState("60");
  const [price, setPrice] = useState("");

  function loadServices() {
    fetch("/api/professional/services")
      .then((r) => r.json())
      .then((d) => setServices(d.services ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(loadServices, []);

  async function handleSave() {
    setError(null);
    const priceCents = Math.round(parseFloat(price.replace(",", ".")) * 100);
    if (!name || !duration || isNaN(priceCents)) {
      setError("Preencha todos os campos corretamente.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/professional/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, durationMinutes: parseInt(duration), priceCents }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error);
      return;
    }
    setName("");
    setDuration("60");
    setPrice("");
    setShowForm(false);
    loadServices();
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--cream)" }}>
      <PainelNav />

      <main className="flex-1 px-6 py-8 pb-24 md:pb-8 max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl mb-1">Serviços</h1>
            <p className="text-sm" style={{ color: "var(--clay)" }}>
              O que aparece para o cliente escolher na sua vitrine.
            </p>
          </div>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="p-3 rounded-full text-white shrink-0"
            style={{ background: "var(--accent)" }}
          >
            {showForm ? <X size={18} /> : <Plus size={18} />}
          </button>
        </div>

        {showForm && (
          <div className="mb-6 p-4 rounded-2xl border bg-white flex flex-col gap-3" style={{ borderColor: "var(--line)" }}>
            <input
              placeholder="Nome do serviço (ex: Alongamento em gel)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="p-3 rounded-xl border outline-none"
              style={{ borderColor: "var(--line)" }}
            />
            <div className="flex gap-3">
              <input
                type="number"
                placeholder="Duração (min)"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="flex-1 p-3 rounded-xl border outline-none"
                style={{ borderColor: "var(--line)" }}
              />
              <input
                type="text"
                placeholder="Preço (R$)"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="flex-1 p-3 rounded-xl border outline-none"
                style={{ borderColor: "var(--line)" }}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              onClick={handleSave}
              disabled={saving}
              className="py-3 rounded-full text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "var(--accent)" }}
            >
              {saving && <Loader2 className="animate-spin" size={16} />}
              Salvar serviço
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
            <p style={{ color: "var(--clay)" }}>Nenhum serviço cadastrado ainda.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {services.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl border bg-white flex justify-between items-center" style={{ borderColor: "var(--line)" }}>
                <div>
                  <div className="font-medium">{s.name}</div>
                  <div className="text-sm flex items-center gap-1 mt-0.5" style={{ color: "var(--clay)" }}>
                    <Clock size={13} /> {s.durationMinutes} min
                  </div>
                </div>
                <div className="font-mono text-sm" style={{ color: "var(--accent)" }}>
                  {formatPrice(s.priceCents)}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

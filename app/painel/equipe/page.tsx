"use client";

import { useEffect, useState } from "react";
import { PainelNav } from "@/components/PainelNav";
import { Plus, Loader2, X, Lock } from "lucide-react";

type Member = { id: string; name: string; photoUrl: string | null; active: boolean };

export default function EquipePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");

  function loadMembers() {
    fetch("/api/professional/team")
      .then((r) => r.json())
      .then((d) => setMembers(d.members ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(loadMembers, []);

  async function handleSave() {
    setError(null);
    if (!name.trim()) {
      setError("Informe o nome da profissional.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/professional/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error);
      return;
    }
    setName("");
    setShowForm(false);
    loadMembers();
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--cream)" }}>
      <PainelNav />

      <main className="flex-1 px-6 py-8 pb-24 md:pb-8 max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl mb-1">Equipe</h1>
            <p className="text-sm" style={{ color: "var(--clay)" }}>
              Cada profissional ganha sua própria sub-agenda no Google Calendar.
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
              placeholder="Nome da profissional"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="p-3 rounded-xl border outline-none"
              style={{ borderColor: "var(--line)" }}
            />
            {error && (
              <div className="flex items-start gap-2 text-sm p-3 rounded-xl" style={{ background: "var(--accent-soft)", color: "var(--ink)" }}>
                <Lock size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="py-3 rounded-full text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "var(--accent)" }}
            >
              {saving && <Loader2 className="animate-spin" size={16} />}
              Adicionar à equipe
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin" size={22} style={{ color: "var(--clay)" }} />
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border bg-white" style={{ borderColor: "var(--line)" }}>
            <p style={{ color: "var(--clay)" }}>Nenhuma profissional cadastrada ainda.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {members.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl border bg-white flex items-center gap-3" style={{ borderColor: "var(--line)" }}>
                {m.photoUrl ? (
                  <img src={m.photoUrl} alt={m.name} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium shrink-0"
                    style={{ background: "var(--accent)" }}
                  >
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="font-medium">{m.name}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

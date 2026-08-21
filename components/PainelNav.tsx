"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Scissors, Users, Settings } from "lucide-react";

const NAV_ITEMS = [
  { href: "/painel", label: "Agenda", icon: Calendar },
  { href: "/painel/servicos", label: "Serviços", icon: Scissors },
  { href: "/painel/equipe", label: "Equipe", icon: Users },
  { href: "/painel/configuracoes", label: "Ajustes", icon: Settings },
];

export function PainelNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop: barra lateral */}
      <nav
        className="hidden md:flex flex-col w-56 shrink-0 border-r p-4 gap-1 min-h-screen"
        style={{ borderColor: "var(--line)" }}
      >
        <div className="font-display text-xl mb-6 px-2" style={{ color: "var(--ink)" }}>
          Agendai
        </div>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{
                background: active ? "var(--accent-soft)" : "transparent",
                color: active ? "var(--accent)" : "var(--clay)",
              }}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Mobile: barra inferior fixa */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 flex justify-around items-center py-2 border-t bg-white z-10"
        style={{ borderColor: "var(--line)" }}
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-xs"
              style={{ color: active ? "var(--accent)" : "var(--clay)" }}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

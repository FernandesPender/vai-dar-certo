"use client";

import { signIn } from "next-auth/react";

export default function EntrarPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "var(--cream)" }}>
      <div className="max-w-sm w-full text-center">
        <h1 className="text-3xl mb-2">Agendai</h1>
        <p className="mb-10" style={{ color: "var(--clay)" }}>
          Sua agenda online, sem trabalho braçal.
        </p>
        <button
          onClick={() => signIn("google", { callbackUrl: "/painel" })}
          className="w-full flex items-center justify-center gap-3 py-3.5 rounded-full border bg-white font-medium hover:shadow-md transition-shadow"
          style={{ borderColor: "var(--line)" }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20">
            <path fill="#4285F4" d="M19.6 10.23c0-.68-.06-1.36-.17-2H10v3.79h5.4a4.6 4.6 0 01-2 3.02v2.5h3.23c1.9-1.75 2.98-4.32 2.98-7.31z" />
            <path fill="#34A853" d="M10 20c2.7 0 4.96-.9 6.62-2.44l-3.23-2.5c-.9.6-2.05.96-3.39.96-2.6 0-4.8-1.76-5.6-4.12H1.06v2.59A10 10 0 0010 20z" />
            <path fill="#FBBC05" d="M4.4 11.9a6 6 0 010-3.8V5.51H1.06a10 10 0 000 8.98l3.34-2.6z" />
            <path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.96 9.96 0 0010 0 10 10 0 001.06 5.51L4.4 8.1C5.2 5.74 7.4 3.98 10 3.98z" />
          </svg>
          Entrar com Google
        </button>
        <p className="text-xs mt-6" style={{ color: "var(--clay)" }}>
          Ao entrar, criamos automaticamente sua agenda no Google Calendar.
        </p>
      </div>
    </div>
  );
}

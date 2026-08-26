import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { professionals, bookings } from "@/lib/db/schema";
import { eq, gte, sql } from "drizzle-orm";
import { PLAN_LIMITS } from "@/lib/plans";

/**
 * Dashboard admin é somente leitura por design — nenhuma rota aqui aprova
 * ou bloqueia clientes manualmente. Quem controla acesso é o webhook da
 * Kiwify (/api/webhook/kiwify). Isso é intencional, não uma limitação.
 */
export async function GET() {
  const session = await auth();

  // Proteção simples de admin: lista de emails autorizados via env var.
  const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim());
  if (!session?.user?.email || !adminEmails.includes(session.user.email)) {
    return NextResponse.json({ error: "Acesso restrito" }, { status: 403 });
  }

  const all = await db.query.professionals.findMany();

  const activeCount = all.filter((p) => p.subscriptionStatus === "active").length;
  const trialingCount = all.filter((p) => p.subscriptionStatus === "trialing").length;
  const pastDueCount = all.filter((p) => p.subscriptionStatus === "past_due").length;
  const canceledCount = all.filter((p) => p.subscriptionStatus === "canceled").length;

  const mrr = all
    .filter((p) => p.subscriptionStatus === "active")
    .reduce((sum, p) => sum + PLAN_LIMITS[p.plan].priceCents, 0);

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [{ count: bookingsLast30d }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookings)
    .where(gte(bookings.createdAt, thirtyDaysAgo));

  return NextResponse.json({
    totals: {
      professionals: all.length,
      active: activeCount,
      trialing: trialingCount,
      pastDue: pastDueCount,
      canceled: canceledCount,
    },
    mrrCents: mrr,
    bookingsLast30d,
    recentProfessionals: all
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 10)
      .map((p) => ({
        businessName: p.businessName,
        email: p.email,
        plan: p.plan,
        status: p.subscriptionStatus,
        createdAt: p.createdAt,
      })),
  });
}

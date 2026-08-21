import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { professionals, teamMembers, services } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * Dados públicos da vitrine (agendai.com/[slug]). Se a assinatura não
 * estiver ativa, retorna indisponível — é aqui que a "trava" automática
 * do webhook se manifesta para o cliente final.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.slug, slug),
  });

  if (!pro) {
    return NextResponse.json({ error: "Página não encontrada" }, { status: 404 });
  }

  if (pro.subscriptionStatus !== "active" && pro.subscriptionStatus !== "trialing") {
    return NextResponse.json(
      {
        available: false,
        businessName: pro.businessName,
        reason: "Esta agenda está temporariamente indisponível.",
      },
      { status: 200 }
    );
  }

  const [members, serviceList] = await Promise.all([
    db.query.teamMembers.findMany({
      where: and(eq(teamMembers.professionalId, pro.id), eq(teamMembers.active, true)),
    }),
    db.query.services.findMany({
      where: and(eq(services.professionalId, pro.id), eq(services.active, true)),
    }),
  ]);

  return NextResponse.json({
    available: true,
    businessName: pro.businessName,
    logoUrl: pro.logoUrl,
    accentColor: pro.accentColor,
    teamMembers: members.map((m) => ({ id: m.id, name: m.name, photoUrl: m.photoUrl })),
    services: serviceList.map((s) => ({
      id: s.id,
      name: s.name,
      durationMinutes: s.durationMinutes,
      priceCents: s.priceCents,
    })),
  });
}

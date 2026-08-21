import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { professionals, teamMembers, services } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getAvailableSlots } from "@/lib/availability";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const searchParams = req.nextUrl.searchParams;
  const teamMemberId = searchParams.get("teamMemberId");
  const serviceId = searchParams.get("serviceId");
  const dateStr = searchParams.get("date"); // formato YYYY-MM-DD

  if (!teamMemberId || !serviceId || !dateStr) {
    return NextResponse.json(
      { error: "Parâmetros obrigatórios: teamMemberId, serviceId, date" },
      { status: 400 }
    );
  }

  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.slug, slug),
  });
  if (!pro || (pro.subscriptionStatus !== "active" && pro.subscriptionStatus !== "trialing")) {
    return NextResponse.json({ error: "Indisponível" }, { status: 404 });
  }

  const member = await db.query.teamMembers.findFirst({
    where: and(eq(teamMembers.id, teamMemberId), eq(teamMembers.professionalId, pro.id)),
  });
  const service = await db.query.services.findFirst({
    where: and(eq(services.id, serviceId), eq(services.professionalId, pro.id)),
  });

  if (!member || !service) {
    return NextResponse.json({ error: "Profissional ou serviço inválido" }, { status: 404 });
  }

  // Evita input malformado forçar timezone incorreto: parse manual YYYY-MM-DD
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);

  const slots = await getAvailableSlots({
    professionalId: pro.id,
    teamMemberId: member.id,
    calendarId: member.googleCalendarId,
    date,
    serviceDurationMinutes: service.durationMinutes,
  });

  return NextResponse.json({
    slots: slots.map((s) => ({ start: s.start.toISOString(), end: s.end.toISOString() })),
  });
}

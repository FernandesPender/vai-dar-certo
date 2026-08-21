import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { professionals, teamMembers, services, bookings } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { createBookingEvent } from "@/lib/google-calendar";
import { z } from "zod";
import crypto from "crypto";

const confirmSchema = z.object({
  teamMemberId: z.string().uuid(),
  serviceId: z.string().uuid(),
  start: z.string().datetime(),
  clientName: z.string().min(1, "Informe seu nome"),
  clientWhatsapp: z.string().min(8, "Informe um WhatsApp válido"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json();
  const parsed = confirmSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.slug, slug),
  });
  if (!pro || (pro.subscriptionStatus !== "active" && pro.subscriptionStatus !== "trialing")) {
    return NextResponse.json({ error: "Esta agenda está indisponível." }, { status: 404 });
  }

  const member = await db.query.teamMembers.findFirst({
    where: and(
      eq(teamMembers.id, parsed.data.teamMemberId),
      eq(teamMembers.professionalId, pro.id)
    ),
  });
  const service = await db.query.services.findFirst({
    where: and(eq(services.id, parsed.data.serviceId), eq(services.professionalId, pro.id)),
  });

  if (!member || !service) {
    return NextResponse.json({ error: "Profissional ou serviço inválido" }, { status: 404 });
  }

  const start = new Date(parsed.data.start);
  const end = new Date(start.getTime() + service.durationMinutes * 60_000);

  // Revalida disponibilidade no exato momento da confirmação, para evitar
  // corrida entre dois clientes tentando o mesmo horário simultaneamente.
  const { getAvailableSlots } = await import("@/lib/availability");
  const freshSlots = await getAvailableSlots({
    professionalId: pro.id,
    teamMemberId: member.id,
    calendarId: member.googleCalendarId,
    date: start,
    serviceDurationMinutes: service.durationMinutes,
  });
  const stillFree = freshSlots.some((s) => s.start.getTime() === start.getTime());
  if (!stillFree) {
    return NextResponse.json(
      { error: "Esse horário acabou de ser ocupado. Escolha outro." },
      { status: 409 }
    );
  }

  const cancelToken = crypto.randomBytes(24).toString("hex");

  const googleEventId = await createBookingEvent({
    professionalId: pro.id,
    calendarId: member.googleCalendarId,
    summary: `${service.name} — ${parsed.data.clientName}`,
    description: [
      `Cliente: ${parsed.data.clientName}`,
      `WhatsApp: ${parsed.data.clientWhatsapp}`,
      `Serviço: ${service.name}`,
      `Agendado via Agendai (agendai.com/${slug})`,
    ].join("\n"),
    start,
    end,
  });

  await db.insert(bookings).values({
    professionalId: pro.id,
    teamMemberId: member.id,
    serviceId: service.id,
    googleEventId,
    clientName: parsed.data.clientName,
    clientWhatsapp: parsed.data.clientWhatsapp,
    startsAt: start,
    endsAt: end,
    cancelToken,
  });

  const proWhatsappDigits = pro.whatsapp.replace(/\D/g, "");
  const waMessage = encodeURIComponent(
    `Olá! Acabei de agendar *${service.name}* com ${member.name} para ${start.toLocaleString("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    })}. Meu nome é ${parsed.data.clientName}.`
  );

  const cancelUrl = `${req.nextUrl.origin}/cancelar/${cancelToken}`;

  return NextResponse.json({
    success: true,
    cancelToken,
    cancelUrl,
    whatsappUrl: `https://wa.me/${proWhatsappDigits}?text=${waMessage}`,
  });
}

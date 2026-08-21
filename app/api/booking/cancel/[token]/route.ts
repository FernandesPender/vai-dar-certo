import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { bookings, teamMembers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { cancelBookingEvent } from "@/lib/google-calendar";

/**
 * Link de cancelamento enviado ao cliente (ex: agendai.com/cancelar/[token]).
 * Resolve o problema de "cliente quer remarcar/cancelar sem precisar
 * mandar mensagem manual pra profissional".
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.cancelToken, token),
  });

  if (!booking) {
    return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
  }

  if (booking.status === "canceled") {
    return NextResponse.json({ success: true, note: "já estava cancelado" });
  }

  const member = await db.query.teamMembers.findFirst({
    where: eq(teamMembers.id, booking.teamMemberId),
  });
  if (!member) {
    return NextResponse.json({ error: "Erro ao localizar agenda" }, { status: 500 });
  }

  await cancelBookingEvent({
    professionalId: booking.professionalId,
    calendarId: member.googleCalendarId,
    eventId: booking.googleEventId,
  });

  await db
    .update(bookings)
    .set({ status: "canceled" })
    .where(eq(bookings.id, booking.id));

  return NextResponse.json({ success: true });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.cancelToken, token),
  });
  if (!booking) {
    return NextResponse.json({ error: "Agendamento não encontrado" }, { status: 404 });
  }
  return NextResponse.json({
    clientName: booking.clientName,
    startsAt: booking.startsAt,
    status: booking.status,
  });
}

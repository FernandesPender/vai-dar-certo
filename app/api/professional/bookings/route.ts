import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { bookings, teamMembers, services } from "@/lib/db/schema";
import { eq, and, gte, lt } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const dateParam = req.nextUrl.searchParams.get("date");
  const date = dateParam ? new Date(dateParam) : new Date();
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      id: bookings.id,
      clientName: bookings.clientName,
      clientWhatsapp: bookings.clientWhatsapp,
      startsAt: bookings.startsAt,
      endsAt: bookings.endsAt,
      status: bookings.status,
      memberName: teamMembers.name,
      serviceName: services.name,
    })
    .from(bookings)
    .leftJoin(teamMembers, eq(bookings.teamMemberId, teamMembers.id))
    .leftJoin(services, eq(bookings.serviceId, services.id))
    .where(
      and(
        eq(bookings.professionalId, session.user.id),
        gte(bookings.startsAt, dayStart),
        lt(bookings.startsAt, dayEnd)
      )
    );

  rows.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));

  return NextResponse.json({ bookings: rows });
}

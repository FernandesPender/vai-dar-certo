import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { services } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  durationMinutes: z.number().int().min(5).max(600),
  priceCents: z.number().int().min(0),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const list = await db.query.services.findMany({
    where: eq(services.professionalId, session.user.id),
  });

  return NextResponse.json({ services: list });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [service] = await db
    .insert(services)
    .values({
      professionalId: session.user.id,
      ...parsed.data,
    })
    .returning();

  return NextResponse.json({ service }, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { teamMembers, professionals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createTeamMemberCalendar } from "@/lib/google-calendar";
import { canAddTeamMember } from "@/lib/plans";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const members = await db.query.teamMembers.findMany({
    where: eq(teamMembers.professionalId, session.user.id),
  });

  return NextResponse.json({ members });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  if (session.user.subscriptionStatus !== "active" && session.user.subscriptionStatus !== "trialing") {
    return NextResponse.json(
      { error: "Assinatura inativa. Regularize o pagamento para continuar." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.id, session.user.id),
  });
  if (!pro) {
    return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });
  }

  const currentCount = await db.query.teamMembers.findMany({
    where: eq(teamMembers.professionalId, pro.id),
  });

  if (!canAddTeamMember(pro.plan, currentCount.length)) {
    return NextResponse.json(
      {
        error: `Seu plano (${pro.plan}) atingiu o limite de profissionais. Faça upgrade para adicionar mais.`,
      },
      { status: 403 }
    );
  }

  const googleCalendarId = await createTeamMemberCalendar({
    professionalId: pro.id,
    memberName: parsed.data.name,
  });

  const [member] = await db
    .insert(teamMembers)
    .values({
      professionalId: pro.id,
      name: parsed.data.name,
      googleCalendarId,
    })
    .returning();

  return NextResponse.json({ member }, { status: 201 });
}

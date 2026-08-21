import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { professionals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const updateSchema = z.object({
  businessName: z.string().min(1).optional(),
  whatsapp: z.string().min(8).optional(),
  accentColor: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.id, session.user.id),
  });
  if (!pro) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });

  return NextResponse.json({
    businessName: pro.businessName,
    whatsapp: pro.whatsapp,
    accentColor: pro.accentColor,
    slug: pro.slug,
    plan: pro.plan,
    subscriptionStatus: pro.subscriptionStatus,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  await db
    .update(professionals)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(professionals.id, session.user.id));

  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { professionals, webhookEvents } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

/**
 * Webhook da Kiwify — a "Camada Admin" não tem botão de aprovar/bloquear
 * cliente. Este endpoint é a única coisa que muda o status de assinatura.
 *
 * Fluxo:
 *  1. Kiwify assina o payload com HMAC (token secreto configurado no painel
 *     da Kiwify em Webhooks). Validamos a assinatura antes de confiar em
 *     qualquer dado do corpo da requisição.
 *  2. Mapeamos o evento (compra aprovada, assinatura renovada, cancelada,
 *     em atraso) para um status interno.
 *  3. Gravamos o evento bruto em webhook_events antes de processar, para
 *     conseguir reprocessar em caso de bug — nunca processe e descarte.
 *
 * IMPORTANTE: os nomes exatos dos campos do payload (product_id por plano,
 * nomenclatura de "order_status") variam conforme a configuração da conta
 * Kiwify. Ajuste os mapeamentos abaixo (PLAN_BY_PRODUCT_ID e a leitura de
 * `event`/`order_status`) contra um payload real de teste antes de ativar
 * em produção — a Kiwify tem um modo de "testar webhook" no painel.
 */

// Mapeia o product_id de cada plano na Kiwify para o enum interno.
// Preencha com os IDs reais dos seus 3 produtos/planos na Kiwify.
const PLAN_BY_PRODUCT_ID: Record<string, "solo" | "equipe" | "ilimitado"> = {
  // "prod_xxxxxxxx": "solo",
  // "prod_yyyyyyyy": "equipe",
  // "prod_zzzzzzzz": "ilimitado",
};

function isValidSignature(rawBody: string, signature: string | null) {
  if (!signature || !process.env.KIWIFY_WEBHOOK_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", process.env.KIWIFY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  // Comparação em tempo constante para evitar timing attack
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-kiwify-signature");

  if (!isValidSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody);

  // Log de auditoria — sempre grava antes de processar
  const [logRow] = await db
    .insert(webhookEvents)
    .values({
      source: "kiwify",
      eventType: payload.event ?? payload.order_status ?? "unknown",
      payload: rawBody,
    })
    .returning();

  const customerEmail: string | undefined = payload.Customer?.email;
  const orderStatus: string | undefined = payload.order_status;
  const productId: string | undefined = payload.Product?.product_id;
  const subscriptionId: string | undefined = payload.subscription_id;
  const customerId: string | undefined = payload.Customer?.id;

  if (!customerEmail) {
    return NextResponse.json({ received: true, note: "sem email do cliente" });
  }

  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.email, customerEmail),
  });

  if (!pro) {
    // Cliente comprou mas ainda não fez login com Google no Agendai.
    // Nada a atualizar agora; quando ela logar, o signIn callback pode
    // consultar a Kiwify (ou aguardamos o próximo evento) para liberar.
    // Registrar isso é suficiente por ora — sem ação manual necessária.
    return NextResponse.json({
      received: true,
      note: "profissional ainda não cadastrada no Agendai",
    });
  }

  const plan = productId ? PLAN_BY_PRODUCT_ID[productId] : undefined;

  // Estados possíveis reportados pela Kiwify: paid / refused / refunded /
  // chargedback / canceled — mapeamento defensivo abaixo.
  let subscriptionStatus: "active" | "past_due" | "canceled" = "active";
  if (["refused", "refunded", "chargedback", "canceled"].includes(orderStatus ?? "")) {
    subscriptionStatus = "canceled";
  } else if (orderStatus === "past_due") {
    subscriptionStatus = "past_due";
  } else if (orderStatus === "paid" || orderStatus === "approved") {
    subscriptionStatus = "active";
  }

  await db
    .update(professionals)
    .set({
      ...(plan ? { plan } : {}),
      subscriptionStatus,
      kiwifyCustomerId: customerId ?? pro.kiwifyCustomerId,
      kiwifySubscriptionId: subscriptionId ?? pro.kiwifySubscriptionId,
      updatedAt: new Date(),
    })
    .where(eq(professionals.id, pro.id));

  await db
    .update(webhookEvents)
    .set({ processedAt: new Date() })
    .where(eq(webhookEvents.id, logRow.id));

  return NextResponse.json({ received: true, status: subscriptionStatus });
}

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "@/lib/db";
import { professionals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { createPrimaryCalendar } from "@/lib/google-calendar";

// Gera um slug único a partir do nome do negócio (ex: "Salão da Ana" -> "salaodaana")
function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 40);
}

async function generateUniqueSlug(base: string) {
  let slug = slugify(base) || "profissional";
  let suffix = 0;
  // Tenta slug limpo primeiro, senão vai anexando número
  while (true) {
    const candidate = suffix === 0 ? slug : `${slug}${suffix}`;
    const existing = await db.query.professionals.findFirst({
      where: eq(professionals.slug, candidate),
    });
    if (!existing) return candidate;
    suffix += 1;
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      // Escopos pedidos de uma vez só no consentimento inicial:
      // login básico + acesso ao Google Calendar (ler/criar eventos e
      // sub-agendas). Isso evita um segundo fluxo de "conectar depois".
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/calendar",
          ].join(" "),
          access_type: "offline", // necessário para receber refresh_token
          prompt: "consent", // garante refresh_token mesmo em re-login
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!account || !user.email || !user.id) return false;

      const existing = await db.query.professionals.findFirst({
        where: eq(professionals.googleId, account.providerAccountId),
      });

      if (existing) {
        // Atualiza tokens a cada login (o access_token expira em ~1h)
        await db
          .update(professionals)
          .set({
            googleAccessToken: account.access_token,
            googleRefreshToken:
              account.refresh_token ?? existing.googleRefreshToken,
            googleTokenExpiry: account.expires_at
              ? new Date(account.expires_at * 1000)
              : null,
            updatedAt: new Date(),
          })
          .where(eq(professionals.id, existing.id));
        return true;
      }

      // Primeiro login: cria a conta, gera slug e a Agenda Principal
      const businessNameGuess = user.name ?? "Meu Negócio";
      const slug = await generateUniqueSlug(businessNameGuess);

      const primaryCalendarId = await createPrimaryCalendar({
        accessToken: account.access_token!,
        summary: `Agendai — ${businessNameGuess}`,
      });

      await db.insert(professionals).values({
        googleId: account.providerAccountId,
        email: user.email,
        name: user.name ?? "",
        avatarUrl: user.image,
        googleAccessToken: account.access_token,
        googleRefreshToken: account.refresh_token,
        googleTokenExpiry: account.expires_at
          ? new Date(account.expires_at * 1000)
          : null,
        primaryCalendarId,
        slug,
        businessName: businessNameGuess,
        whatsapp: "",
        // Nova conta começa em "trialing" até o webhook da Kiwify confirmar
        // o pagamento e liberar o plano contratado.
        subscriptionStatus: "trialing",
      });

      return true;
    },
    async session({ session, token }) {
      if (session.user?.email) {
        const professional = await db.query.professionals.findFirst({
          where: eq(professionals.email, session.user.email),
        });
        if (professional) {
          session.user.id = professional.id;
          session.user.slug = professional.slug;
          session.user.plan = professional.plan;
          session.user.subscriptionStatus = professional.subscriptionStatus;
        }
      }
      return session;
    },
    async jwt({ token }) {
      return token;
    },
  },
  pages: {
    signIn: "/entrar",
  },
});

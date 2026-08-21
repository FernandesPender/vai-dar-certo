import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";

// ── Enums ──────────────────────────────────────────────────────────────────

export const planEnum = pgEnum("plan", ["solo", "equipe", "ilimitado"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "past_due",
  "canceled",
  "trialing",
]);

// ── Profissional (dona da conta / salão) ────────────────────────────────────
// Uma linha por conta que assina o Agendai. É quem faz login com Google.

export const professionals = pgTable("professionals", {
  id: uuid("id").defaultRandom().primaryKey(),

  // Identidade / login
  googleId: text("google_id").notNull().unique(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),

  // Google Calendar tokens (criptografados na aplicação antes de salvar)
  googleAccessToken: text("google_access_token"),
  googleRefreshToken: text("google_refresh_token"),
  googleTokenExpiry: timestamp("google_token_expiry"),

  // A "Agenda Principal" no Google Calendar dela
  primaryCalendarId: text("primary_calendar_id"),

  // Vitrine pública
  slug: text("slug").notNull().unique(), // ex: "salaodaana" -> agendai.com/salaodaana
  businessName: text("business_name").notNull(),
  whatsapp: text("whatsapp").notNull(), // formato E.164 ou só dígitos com DDI
  logoUrl: text("logo_url"),
  accentColor: text("accent_color").default("#E85D75"), // cor de marca da vitrine

  // Assinatura (controlada via webhook Kiwify)
  kiwifyCustomerId: text("kiwify_customer_id"),
  kiwifySubscriptionId: text("kiwify_subscription_id"),
  plan: planEnum("plan").notNull().default("solo"),
  subscriptionStatus: subscriptionStatusEnum("subscription_status")
    .notNull()
    .default("trialing"),
  subscriptionRenewsAt: timestamp("subscription_renews_at"),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ── Membros da equipe (sub-agendas) ─────────────────────────────────────────
// Cada membro tem sua própria sub-agenda no Google Calendar da profissional
// dona da conta (calendar secundário, criado via API, não é login separado).

export const teamMembers = pgTable("team_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  professionalId: uuid("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),

  name: text("name").notNull(),
  photoUrl: text("photo_url"),
  googleCalendarId: text("google_calendar_id").notNull(), // sub-agenda criada via API
  active: boolean("active").notNull().default(true),

  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ── Serviços oferecidos ─────────────────────────────────────────────────────

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  professionalId: uuid("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),

  name: text("name").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  priceCents: integer("price_cents").notNull(),
  active: boolean("active").notNull().default(true),

  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ── Horário de funcionamento (por membro da equipe) ────────────────────────
// Regras simples de disponibilidade recorrente; folgas/exceções vivem
// naturalmente no Google Calendar como eventos bloqueando o horário.

export const workingHours = pgTable("working_hours", {
  id: uuid("id").defaultRandom().primaryKey(),
  teamMemberId: uuid("team_member_id")
    .notNull()
    .references(() => teamMembers.id, { onDelete: "cascade" }),

  weekday: integer("weekday").notNull(), // 0 = domingo ... 6 = sábado
  startMinute: integer("start_minute").notNull(), // minutos desde 00:00
  endMinute: integer("end_minute").notNull(),
});

// ── Agendamentos (referência leve; a fonte da verdade é o Google Calendar) ──
// Guardamos uma cópia mínima para: histórico, relatórios, recuperação de
// desastre caso o evento no Google seja apagado, e o link de cancelamento
// enviado ao cliente.

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  professionalId: uuid("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),
  teamMemberId: uuid("team_member_id")
    .notNull()
    .references(() => teamMembers.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id")
    .notNull()
    .references(() => services.id),

  googleEventId: text("google_event_id").notNull(),

  clientName: text("client_name").notNull(),
  clientWhatsapp: text("client_whatsapp").notNull(),

  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at").notNull(),

  status: text("status").notNull().default("confirmed"), // confirmed | canceled
  cancelToken: text("cancel_token").notNull(), // usado no link de cancelamento

  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ── Log de eventos de webhook (auditoria + reprocessamento) ────────────────

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  source: text("source").notNull().default("kiwify"),
  eventType: text("event_type").notNull(),
  payload: text("payload").notNull(), // JSON bruto, para auditoria/replay
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

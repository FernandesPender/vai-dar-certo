import { google } from "googleapis";
import { db } from "@/lib/db";
import { professionals } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Toda a "camada de dados" de agendamentos vive no Google Calendar, não em
 * banco tradicional. Este módulo centraliza as chamadas à API para manter
 * essa fronteira num único lugar.
 *
 * Ponto de atenção (mencionado na avaliação do projeto): a API do Google
 * Calendar tem cota de requisições por projeto/usuário. Para não estourar
 * cota conforme a base cresce, duas decisões de design aqui:
 *  1. freeBusy.query em vez de events.list para checar disponibilidade
 *     (mais barato e feito para exatamente esse propósito).
 *  2. Nenhuma chamada é feita a cada digitação do cliente — só quando ele
 *     efetivamente abre o passo de escolher data/hora.
 */

function getOAuthClient(accessToken: string, refreshToken?: string | null) {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken ?? undefined,
  });
  return client;
}

/** Garante um access_token válido, renovando via refresh_token se expirado. */
async function getValidClientForProfessional(professionalId: string) {
  const pro = await db.query.professionals.findFirst({
    where: eq(professionals.id, professionalId),
  });
  if (!pro || !pro.googleAccessToken) {
    throw new Error("Profissional não conectada ao Google Calendar.");
  }

  const client = getOAuthClient(pro.googleAccessToken, pro.googleRefreshToken);

  const isExpired =
    pro.googleTokenExpiry && new Date(pro.googleTokenExpiry) <= new Date();

  if (isExpired && pro.googleRefreshToken) {
    const { credentials } = await client.refreshAccessToken();
    client.setCredentials(credentials);

    await db
      .update(professionals)
      .set({
        googleAccessToken: credentials.access_token,
        googleTokenExpiry: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : null,
      })
      .where(eq(professionals.id, professionalId));
  }

  return client;
}

/** Cria a "Agenda Principal" da profissional no primeiro login. */
export async function createPrimaryCalendar({
  accessToken,
  summary,
}: {
  accessToken: string;
  summary: string;
}) {
  const client = getOAuthClient(accessToken);
  const calendar = google.calendar({ version: "v3", auth: client });

  const res = await calendar.calendars.insert({
    requestBody: {
      summary,
      timeZone: "America/Sao_Paulo",
    },
  });

  return res.data.id!;
}

/** Cria uma sub-agenda para um novo membro da equipe. */
export async function createTeamMemberCalendar({
  professionalId,
  memberName,
}: {
  professionalId: string;
  memberName: string;
}) {
  const client = await getValidClientForProfessional(professionalId);
  const calendar = google.calendar({ version: "v3", auth: client });

  const res = await calendar.calendars.insert({
    requestBody: {
      summary: memberName,
      timeZone: "America/Sao_Paulo",
    },
  });

  return res.data.id!;
}

/**
 * Retorna os intervalos ocupados de uma sub-agenda num período.
 * Usa freeBusy (mais leve que events.list) — ideal para calcular horários
 * livres em tempo real na página pública do cliente.
 */
export async function getBusyIntervals({
  professionalId,
  calendarId,
  timeMin,
  timeMax,
}: {
  professionalId: string;
  calendarId: string;
  timeMin: Date;
  timeMax: Date;
}) {
  const client = await getValidClientForProfessional(professionalId);
  const calendar = google.calendar({ version: "v3", auth: client });

  const res = await calendar.freebusy.query({
    requestBody: {
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      timeZone: "America/Sao_Paulo",
      items: [{ id: calendarId }],
    },
  });

  const busy = res.data.calendars?.[calendarId]?.busy ?? [];
  return busy.map((b) => ({
    start: new Date(b.start!),
    end: new Date(b.end!),
  }));
}

/** Cria o evento de agendamento na sub-agenda do profissional escolhido. */
export async function createBookingEvent({
  professionalId,
  calendarId,
  summary,
  description,
  start,
  end,
}: {
  professionalId: string;
  calendarId: string;
  summary: string;
  description: string;
  start: Date;
  end: Date;
}) {
  const client = await getValidClientForProfessional(professionalId);
  const calendar = google.calendar({ version: "v3", auth: client });

  const res = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary,
      description,
      start: { dateTime: start.toISOString(), timeZone: "America/Sao_Paulo" },
      end: { dateTime: end.toISOString(), timeZone: "America/Sao_Paulo" },
    },
  });

  return res.data.id!;
}

/** Cancela (apaga) um evento — usado no link de cancelamento do cliente. */
export async function cancelBookingEvent({
  professionalId,
  calendarId,
  eventId,
}: {
  professionalId: string;
  calendarId: string;
  eventId: string;
}) {
  const client = await getValidClientForProfessional(professionalId);
  const calendar = google.calendar({ version: "v3", auth: client });

  await calendar.events.delete({ calendarId, eventId });
}

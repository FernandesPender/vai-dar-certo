import { db } from "@/lib/db";
import { workingHours } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getBusyIntervals } from "@/lib/google-calendar";
import { addMinutes, isBefore, isAfter, startOfDay } from "date-fns";

export type TimeSlot = { start: Date; end: Date };

/**
 * Calcula os horários livres de um membro da equipe em um dia específico,
 * cruzando o horário de trabalho cadastrado (working_hours) com o que já
 * está ocupado no Google Calendar (fonte da verdade para compromissos).
 */
export async function getAvailableSlots({
  professionalId,
  teamMemberId,
  calendarId,
  date,
  serviceDurationMinutes,
}: {
  professionalId: string;
  teamMemberId: string;
  calendarId: string;
  date: Date;
  serviceDurationMinutes: number;
}): Promise<TimeSlot[]> {
  const weekday = date.getDay();

  const hours = await db.query.workingHours.findMany({
    where: eq(workingHours.teamMemberId, teamMemberId),
  });

  const todayHours = hours.filter((h) => h.weekday === weekday);
  if (todayHours.length === 0) return []; // não trabalha nesse dia

  const dayStart = startOfDay(date);

  // Busca o que já está ocupado no Google Calendar para o dia inteiro
  const busy = await getBusyIntervals({
    professionalId,
    calendarId,
    timeMin: dayStart,
    timeMax: addMinutes(dayStart, 24 * 60),
  });

  const now = new Date();
  const STEP_MINUTES = 15; // granularidade dos horários oferecidos
  const slots: TimeSlot[] = [];

  for (const block of todayHours) {
    let cursor = addMinutes(dayStart, block.startMinute);
    const blockEnd = addMinutes(dayStart, block.endMinute);

    while (
      isBefore(addMinutes(cursor, serviceDurationMinutes), blockEnd) ||
      +addMinutes(cursor, serviceDurationMinutes) === +blockEnd
    ) {
      const slotStart = cursor;
      const slotEnd = addMinutes(cursor, serviceDurationMinutes);

      const isPast = isBefore(slotStart, now);
      const overlapsBusy = busy.some(
        (b) => isBefore(slotStart, b.end) && isAfter(slotEnd, b.start)
      );

      if (!isPast && !overlapsBusy) {
        slots.push({ start: slotStart, end: slotEnd });
      }

      cursor = addMinutes(cursor, STEP_MINUTES);
    }
  }

  return slots;
}

import type { DayStatus, Dose, Logs, Medicine, Now, Status } from "./types";
import { addDays } from "./dates";

export const doseKey = (medId: string, time: string) => `${medId}@${time}`;

/** The doses due on a date, in time order. Archived medicines still count for the days up to their end. */
export function dosesOn(medicines: Medicine[], iso: string): Dose[] {
  const out: Dose[] = [];
  for (const m of medicines) {
    if (iso < m.start || (m.end && iso > m.end)) continue;
    for (const time of m.times) out.push({ medId: m.id, name: m.name, dose: m.dose, time, key: doseKey(m.id, time) });
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.name.localeCompare(b.name));
}

/** What happened to one dose. Only Taken and Skipped are stored; the rest come from the clock. */
export function statusOf(dose: Dose, iso: string, logs: Logs, now: Now): Status {
  const mark = logs[iso]?.[dose.key];
  if (mark) return mark.s === "t" ? "taken" : "skipped";
  if (iso < now.date) return "missed";
  if (iso > now.date) return "upcoming";
  return dose.time <= now.time ? "due" : "upcoming";
}

/** Taken, skipped and missed are decided. Due and upcoming doses still can change. */
export const isDecided = (s: Status) => s === "taken" || s === "skipped" || s === "missed";

export function dayStatus(statuses: Status[]): DayStatus {
  if (statuses.length === 0) return "none";
  const taken = statuses.filter((s) => s === "taken").length;
  const notTaken = statuses.filter((s) => s === "skipped" || s === "missed").length;
  const pending = statuses.length - taken - notTaken;
  if (notTaken === 0) return pending > 0 ? "pending" : "complete";
  return taken > 0 ? "partial" : "missed";
}

/** The last day a stopped medicine is due: today if something was already marked today, else yesterday. */
export function archiveEnd(med: Medicine, logs: Logs, today: string): string {
  const markedToday = med.times.some((t) => logs[today]?.[doseKey(med.id, t)]);
  const end = markedToday ? today : addDays(today, -1);
  return end < med.start ? med.start : end;
}

/**
 * Change the times of a medicine without rewriting the past. If it has no history yet (it starts today and
 * nothing is marked), it is edited in place. Otherwise the old schedule ends (yesterday, or today if a dose was
 * already marked today) and the new one starts the next day.
 */
export function changeTimes(med: Medicine, times: string[], logs: Logs, today: string, newId: string): Medicine[] {
  if (med.start >= today && !med.times.some((t) => logs[today]?.[doseKey(med.id, t)])) return [{ ...med, start: today, times }];
  const { end: _oldEnd, ...rest } = med;
  const end = archiveEnd(med, logs, today);
  // The new schedule starts the day after the old one ends, so no day has both.
  return [
    { ...med, end, archived: true },
    { ...rest, id: newId, times, start: addDays(end, 1), archived: false },
  ];
}

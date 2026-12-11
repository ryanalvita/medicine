import type { Logs, Mark, Medicine } from "./types";
import { isIso, isTime, yearOf } from "./dates";

// Stored in Firestore under users/{uid}/sites/{siteId}:
//   "medicine"        -> { medicines: Medicine[] }
//   "medicine-<year>" -> { days: Logs for that year }   (one document per year keeps each far below 1 MB)
export const CONFIG_ID = "medicine";
export const yearDocId = (year: number) => `medicine-${year}`;

const MAX_MEDICINES = 40;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

/** Keep only valid medicines. Anything unusable is dropped. */
export function cleanMedicines(raw: unknown): Medicine[] {
  const list = (raw as { medicines?: unknown } | null)?.medicines;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: Medicine[] = [];
  for (const r of list) {
    if (typeof r !== "object" || r === null) continue;
    const m = r as Record<string, unknown>;
    if (typeof m.id !== "string" || !ID.test(m.id) || seen.has(m.id)) continue;
    const name = typeof m.name === "string" ? m.name.trim().slice(0, 60) : "";
    if (!name || !isIso(m.start) || !Array.isArray(m.times)) continue;
    const times = [...new Set(m.times.filter(isTime))].sort().slice(0, 8);
    if (times.length === 0) continue;
    const med: Medicine = {
      id: m.id,
      name,
      dose: typeof m.dose === "string" ? m.dose.trim().slice(0, 40) : "",
      times,
      start: m.start,
      archived: m.archived === true,
    };
    if (isIso(m.end) && m.end >= m.start) med.end = m.end;
    seen.add(m.id);
    out.push(med);
    if (out.length >= MAX_MEDICINES) break;
  }
  return out;
}

/** Read one year's document. Only valid marks on valid dates are kept. */
export function cleanLogs(raw: unknown): Logs {
  const days = (raw as { days?: unknown } | null)?.days;
  const out: Logs = {};
  if (typeof days !== "object" || days === null) return out;
  for (const [date, marks] of Object.entries(days)) {
    if (!isIso(date) || typeof marks !== "object" || marks === null) continue;
    const clean: Record<string, Mark> = {};
    for (const [key, v] of Object.entries(marks)) {
      const [id, time] = key.split("@");
      if (!ID.test(id ?? "") || !isTime(time) || typeof v !== "object" || v === null) continue;
      const mark = v as { s?: unknown; at?: unknown };
      if (mark.s !== "t" && mark.s !== "s") continue;
      clean[key] = isTime(mark.at) ? { s: mark.s, at: mark.at } : { s: mark.s };
    }
    if (Object.keys(clean).length) out[date] = clean;
  }
  return out;
}

/** The part of the logs that belongs to one year, as stored. */
export function yearLogs(logs: Logs, year: number): { days: Logs } {
  const days: Logs = {};
  for (const [date, marks] of Object.entries(logs)) if (yearOf(date) === year) days[date] = marks;
  return { days };
}

/** The years that need loading: from the earliest start date to this year. */
export function yearsToLoad(medicines: Medicine[], thisYear: number): number[] {
  const first = medicines.reduce((y, m) => Math.min(y, yearOf(m.start)), thisYear);
  const years: number[] = [];
  for (let y = first; y <= thisYear; y++) years.push(y);
  return years;
}

/** A new, hard-to-clash id for a medicine. */
export function newId(): string {
  return `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

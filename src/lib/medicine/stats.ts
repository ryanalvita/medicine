import type { DayStatus, Logs, Medicine, Now, Status } from "./types";
import { addDays, daysBetween } from "./dates";
import { dayStatus, dosesOn, isDecided, statusOf } from "./schedule";

export interface Counts {
  taken: number;
  skipped: number;
  missed: number;
  /** Taken divided by taken, skipped and missed, as a whole percent. null when nothing is decided yet. */
  pct: number | null;
}

function toCounts(statuses: Status[]): Counts {
  const taken = statuses.filter((s) => s === "taken").length;
  const skipped = statuses.filter((s) => s === "skipped").length;
  const missed = statuses.filter((s) => s === "missed").length;
  const decided = taken + skipped + missed;
  return { taken, skipped, missed, pct: decided ? Math.round((taken / decided) * 100) : null };
}

const statusesOn = (medicines: Medicine[], logs: Logs, iso: string, now: Now) =>
  dosesOn(medicines, iso).map((d) => statusOf(d, iso, logs, now));

export const statusOfDay = (medicines: Medicine[], logs: Logs, iso: string, now: Now): DayStatus =>
  dayStatus(statusesOn(medicines, logs, iso, now));

/** Counts over the last `days` days up to and including today. */
export function rangeCounts(medicines: Medicine[], logs: Logs, now: Now, days: number): Counts {
  const all: Status[] = [];
  for (let i = 0; i < days; i++) all.push(...statusesOn(medicines, logs, addDays(now.date, -i), now));
  return toCounts(all);
}

export interface MedicineCounts extends Counts {
  medId: string;
  name: string;
}

export function perMedicine(medicines: Medicine[], logs: Logs, now: Now, days: number): MedicineCounts[] {
  const out: MedicineCounts[] = [];
  for (const m of medicines) {
    const statuses: Status[] = [];
    for (let i = 0; i < days; i++) {
      const iso = addDays(now.date, -i);
      for (const d of dosesOn([m], iso)) statuses.push(statusOf(d, iso, logs, now));
    }
    if (statuses.some(isDecided)) out.push({ medId: m.id, name: m.name, ...toCounts(statuses) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Days in a row where every dose was taken. Days with no doses, and today while it is still open, do not
 * break a streak. `longest` looks back at most `maxDays` days.
 */
export function streaks(medicines: Medicine[], logs: Logs, now: Now, maxDays = 730): { current: number; longest: number } {
  if (medicines.length === 0) return { current: 0, longest: 0 };
  const earliest = medicines.reduce((a, m) => (m.start < a ? m.start : a), now.date);
  const span = Math.min(daysBetween(earliest, now.date), maxDays);
  let current = 0;
  let longest = 0;
  let run = 0;
  let currentDone = false;
  for (let i = 0; i <= span; i++) {
    const s = statusOfDay(medicines, logs, addDays(now.date, -i), now);
    if (s === "none" || s === "pending") continue;
    if (s === "complete") {
      run++;
      if (!currentDone) current = run;
      longest = Math.max(longest, run);
    } else {
      currentDone = true;
      run = 0;
    }
  }
  return { current, longest };
}

export interface Problem {
  date: string;
  time: string;
  name: string;
  dose: string;
  status: "missed" | "skipped";
}

/** Missed and skipped doses, newest first. */
export function recentProblems(medicines: Medicine[], logs: Logs, now: Now, days = 30, limit = 12): Problem[] {
  const out: Problem[] = [];
  for (let i = 0; i < days && out.length < limit; i++) {
    const iso = addDays(now.date, -i);
    for (const d of [...dosesOn(medicines, iso)].reverse()) {
      const s = statusOf(d, iso, logs, now);
      if (s === "missed" || s === "skipped") out.push({ date: iso, time: d.time, name: d.name, dose: d.dose, status: s });
      if (out.length >= limit) break;
    }
  }
  return out;
}

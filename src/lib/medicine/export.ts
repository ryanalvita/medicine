import type { Logs, Medicine, Now } from "./types";
import { addDays, daysBetween } from "./dates";
import { dosesOn, statusOf } from "./schedule";

// A spreadsheet can run a cell that starts with = + - or @ as a formula, so those cells get a leading quote.
const csvCell = (s: string) => {
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** One row per dose from the earliest start date to today, newest first. Upcoming doses are left out. */
export function toCsv(medicines: Medicine[], logs: Logs, now: Now): string {
  const header = ["Date", "Time", "Medicine", "Dose", "Status", "Marked at"];
  const rows: string[][] = [];
  if (medicines.length) {
    const earliest = medicines.reduce((a, m) => (m.start < a ? m.start : a), now.date);
    const span = daysBetween(earliest, now.date);
    for (let i = 0; i <= span; i++) {
      const iso = addDays(now.date, -i);
      for (const d of [...dosesOn(medicines, iso)].reverse()) {
        const status = statusOf(d, iso, logs, now);
        if (status === "upcoming") continue;
        rows.push([iso, d.time, d.name, d.dose, status, logs[iso]?.[d.key]?.at ?? ""]);
      }
    }
  }
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
}

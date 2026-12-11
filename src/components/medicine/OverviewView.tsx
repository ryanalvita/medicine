import { useState } from "react";
import type { Logs, Medicine, Now } from "../../lib/medicine/types";
import { monthGrid } from "../../lib/medicine/dates";
import { dosesOn, statusOf } from "../../lib/medicine/schedule";
import { perMedicine, rangeCounts, recentProblems, statusOfDay, streaks, type Counts } from "../../lib/medicine/stats";
import { DAY_CELL, DAY_GLYPH, DAY_LABEL, STATUS_BADGE, STATUS_LABEL } from "./status";

interface Props {
  medicines: Medicine[];
  logs: Logs;
  now: Now;
  onOpenDay: (date: string) => void;
}

const PERIODS = [7, 30, 90];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function summary(c: Counts) {
  const parts = [`${c.taken} taken`];
  if (c.skipped) parts.push(`${c.skipped} skipped`);
  if (c.missed) parts.push(`${c.missed} missed`);
  return parts.join(", ");
}

export default function OverviewView({ medicines, logs, now, onOpenDay }: Props) {
  const [year, setYear] = useState(Number(now.date.slice(0, 4)));
  const [month, setMonth] = useState(Number(now.date.slice(5, 7)));
  const [picked, setPicked] = useState<string | null>(null);

  if (medicines.length === 0) {
    return <p className="rounded-2xl border border-line bg-card p-6 text-muted">Add a medicine and mark a few doses, then your overview appears here.</p>;
  }

  const thisMonth = year === Number(now.date.slice(0, 4)) && month === Number(now.date.slice(5, 7));
  const earliest = medicines.reduce((a, m) => (m.start < a ? m.start : a), now.date);
  const atStart = `${year}-${String(month).padStart(2, "0")}` <= earliest.slice(0, 7);
  const weeks = monthGrid(year, month);
  const monthName = new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setPicked(null);
  };
  const { current, longest } = streaks(medicines, logs, now);
  const perMed = perMedicine(medicines, logs, now, 30);
  const problems = recentProblems(medicines, logs, now);
  const pickedRows = picked ? dosesOn(medicines, picked).map((d) => ({ d, status: statusOf(d, picked, logs, now) })) : [];

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="adherence-title" className="flex flex-col gap-3">
        <h2 id="adherence-title" className="text-2xl font-bold">
          Adherence
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PERIODS.map((p) => {
            const c = rangeCounts(medicines, logs, now, p);
            return (
              <div key={p} className="rounded-2xl border border-line bg-card p-4">
                <p className="text-sm font-semibold text-muted">Last {p} days</p>
                <p className="text-3xl font-bold">{c.pct === null ? "n/a" : `${c.pct}%`}</p>
                <p className="text-sm text-muted">{c.pct === null ? "Nothing decided yet" : summary(c)}</p>
              </div>
            );
          })}
        </div>
        <p className="text-muted">
          Streak: <strong className="text-ink">{current}</strong> {current === 1 ? "day" : "days"} in a row with every dose taken. Longest: <strong className="text-ink">{longest}</strong>.
        </p>
        <p className="text-sm text-muted">Percent is taken doses out of taken, skipped and missed. Doses still to come today are not counted.</p>
      </section>

      <section aria-labelledby="calendar-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="calendar-title" className="text-2xl font-bold">
            {monthName}
          </h2>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous month" disabled={atStart} onClick={() => shift(-1)} className="btn btn-ghost min-h-11 min-w-11 px-0 disabled:opacity-30">
              {"←"}
            </button>
            <button type="button" aria-label="Next month" disabled={thisMonth} onClick={() => shift(1)} className="btn btn-ghost min-h-11 min-w-11 px-0 disabled:opacity-30">
              {"→"}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-muted" aria-hidden="true">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {weeks.flat().map((iso) => {
            const inMonth = Number(iso.slice(5, 7)) === month;
            const future = iso > now.date;
            const s = future ? "none" : statusOfDay(medicines, logs, iso, now);
            const label = `${new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" })}: ${future ? "later" : DAY_LABEL[s]}`;
            return (
              <button
                key={iso}
                type="button"
                aria-label={label}
                aria-pressed={picked === iso}
                disabled={!inMonth || future}
                onClick={() => setPicked(picked === iso ? null : iso)}
                className={`flex aspect-square min-h-11 flex-col items-center justify-center rounded-lg text-sm font-semibold ${inMonth ? DAY_CELL[s] : "opacity-0"} ${future ? "opacity-40" : ""} ${picked === iso ? "outline-2 outline-offset-2 outline-ink" : ""}`}
              >
                <span>{Number(iso.slice(8))}</span>
                <span aria-hidden="true" className="text-xs leading-none">
                  {DAY_GLYPH[s]}
                </span>
              </button>
            );
          })}
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm text-muted">
          {(["complete", "partial", "missed", "pending"] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={`inline-block size-4 rounded ${DAY_CELL[s]}`} />
              {s === "complete" ? "All taken" : s === "partial" ? "Some not taken" : s === "missed" ? "None taken" : "Not finished"}
            </li>
          ))}
        </ul>
        {picked && (
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-bold">{new Date(`${picked}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
            {pickedRows.length === 0 ? (
              <p className="mt-1 text-muted">No doses this day.</p>
            ) : (
              <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                {pickedRows.map(({ d, status }) => (
                  <li key={d.key} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 break-words">
                      {d.time} {d.name}
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-semibold ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => onOpenDay(picked)} className="btn btn-ghost mt-3 min-h-11">
              Edit this day
            </button>
          </div>
        )}
      </section>

      {perMed.length > 0 && (
        <section aria-labelledby="per-med-title" className="flex flex-col gap-3">
          <h2 id="per-med-title" className="text-2xl font-bold">
            By medicine, last 30 days
          </h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {perMed.map((m) => (
              <li key={m.medId} className="rounded-2xl border border-line bg-card p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-bold break-words">{m.name}</span>
                  <span className="shrink-0 font-bold">{m.pct}%</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`${m.pct} percent taken`}>
                  <div className="h-full bg-emerald-700" style={{ width: `${m.pct}%` }} />
                </div>
                <p className="mt-1.5 text-sm text-muted">{summary(m)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="problems-title" className="flex flex-col gap-3">
        <h2 id="problems-title" className="text-2xl font-bold">
          Missed and skipped
        </h2>
        {problems.length === 0 ? (
          <p className="text-muted">Nothing missed or skipped in the last 30 days.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {problems.map((p) => (
              <li key={`${p.date}${p.time}${p.name}`} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-2.5">
                <span className="min-w-0 break-words">
                  {new Date(`${p.date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}, {p.time} {p.name}
                </span>
                <span className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-semibold ${STATUS_BADGE[p.status]}`}>{STATUS_LABEL[p.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

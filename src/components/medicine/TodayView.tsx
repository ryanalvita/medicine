import { useEffect, useState } from "react";
import type { Logs, Mark, Medicine, Now } from "../../lib/medicine/types";
import { addDays } from "../../lib/medicine/dates";
import { dosesOn, statusOf } from "../../lib/medicine/schedule";
import { streaks } from "../../lib/medicine/stats";
import TimeField from "./TimeField";
import { STATUS_BADGE, STATUS_LABEL } from "./status";

interface Props {
  medicines: Medicine[];
  logs: Logs;
  now: Now;
  date: string;
  onDate: (date: string) => void;
  onMark: (date: string, key: string, mark: Mark | null) => void;
  onGoMedicines: () => void;
}

const prettyDate = (iso: string, today: string) => {
  const label = new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  if (iso === today) return `Today, ${label}`;
  if (iso === addDays(today, -1)) return `Yesterday, ${label}`;
  return label;
};

export default function TodayView({ medicines, logs, now, date, onDate, onMark, onGoMedicines }: Props) {
  // The dose whose "taken at" time is being edited, and the time in the editor.
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editTime, setEditTime] = useState("08:00");
  const [editError, setEditError] = useState("");
  useEffect(() => setEditKey(null), [date]);
  const doses = dosesOn(medicines, date);
  const earliest = medicines.reduce((a, m) => (m.start < a ? m.start : a), now.date);
  const rows = doses.map((d) => ({ d, status: statusOf(d, date, logs, now) }));
  const takenCount = rows.filter((r) => r.status === "taken").length;
  const { current } = streaks(medicines, logs, now);
  const isToday = date === now.date;
  // Past marks do not get a time. Today's get the time they were tapped.
  const mark = (key: string, s: "t" | "s") => onMark(date, key, isToday ? { s, at: now.time } : { s });

  const openEdit = (key: string, at?: string, fallback?: string) => {
    setEditKey(key);
    setEditTime(at ?? (isToday ? now.time : fallback ?? "08:00"));
    setEditError("");
  };
  const saveEdit = () => {
    if (!editKey) return;
    if (isToday && editTime > now.time) return setEditError("That time is in the future.");
    onMark(date, editKey, { s: "t", at: editTime });
    setEditKey(null);
  };

  if (medicines.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6">
        <h2 className="text-xl font-bold">Add your first medicine</h2>
        <p className="mt-2 text-muted">Add a medicine and the times you take it. Each dose then shows up here to tap.</p>
        <button type="button" onClick={onGoMedicines} className="btn btn-primary mt-4 min-h-12">
          Add a medicine
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Previous day" disabled={date <= earliest} onClick={() => onDate(addDays(date, -1))} className="btn btn-ghost min-h-12 min-w-12 px-0 disabled:opacity-30">
          {"←"}
        </button>
        <input
          type="date"
          aria-label="Day"
          value={date}
          min={earliest}
          max={now.date}
          onChange={(e) => e.target.value && onDate(e.target.value)}
          className="field min-w-0 flex-1"
        />
        <button type="button" aria-label="Next day" disabled={date >= now.date} onClick={() => onDate(addDays(date, 1))} className="btn btn-ghost min-h-12 min-w-12 px-0 disabled:opacity-30">
          {"→"}
        </button>
        {!isToday && (
          <button type="button" onClick={() => onDate(now.date)} className="btn btn-ghost min-h-12">
            Today
          </button>
        )}
      </div>

      <div>
        <h2 className="text-2xl font-bold">{prettyDate(date, now.date)}</h2>
        <p className="mt-1 text-muted">
          {rows.length === 0 ? "Nothing to take this day." : `${takenCount} of ${rows.length} taken.`}
          {isToday && current > 0 && ` ${current}-day streak.`}
        </p>
      </div>

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map(({ d, status }) => {
          const m = logs[date]?.[d.key];
          const decided = status === "taken" || status === "skipped";
          return (
            <li key={d.key} className="rounded-2xl border border-line bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-muted">{d.time}</p>
                  <p className="text-lg font-bold break-words">{d.name}</p>
                  {d.dose && <p className="text-muted break-words">{d.dose}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>
                  {status === "taken" && (
                    <button
                      type="button"
                      title="Change the time taken"
                      aria-label={m?.at ? `Taken at ${m.at}. Change the time` : "Add the time taken"}
                      onClick={() => openEdit(d.key, m?.at, d.time)}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-semibold text-ink transition-colors hover:bg-bg"
                    >
                      {m?.at ?? "Add time"}
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
              {editKey === d.key && (
                <div className="mt-3 flex flex-col gap-2">
                  <span className="font-semibold">Taken at</span>
                  <TimeField label="Taken at" value={editTime} onChange={setEditTime} />
                  {editError && (
                    <p role="alert" className="text-base">
                      {editError}
                    </p>
                  )}
                  <div className="flex gap-3">
                    <button type="button" onClick={saveEdit} className="btn btn-primary min-h-12 flex-1">
                      Save time
                    </button>
                    <button type="button" onClick={() => setEditKey(null)} className="btn btn-ghost min-h-12 flex-1">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              <div className={`mt-3 flex gap-3 ${editKey === d.key ? "hidden" : ""}`}>
                {decided ? (
                  <button type="button" onClick={() => onMark(date, d.key, null)} className="btn btn-ghost min-h-12 flex-1">
                    Undo
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => mark(d.key, "t")} className="btn btn-primary min-h-12 flex-1">
                      Taken
                    </button>
                    <button type="button" onClick={() => mark(d.key, "s")} className="btn btn-ghost min-h-12 flex-1">
                      Skip
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

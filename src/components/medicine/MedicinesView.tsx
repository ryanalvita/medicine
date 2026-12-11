import { useState, type FormEvent } from "react";
import type { Logs, Medicine, Now } from "../../lib/medicine/types";
import { isIso, isTime } from "../../lib/medicine/dates";
import { archiveEnd, changeTimes } from "../../lib/medicine/schedule";
import { newId } from "../../lib/medicine/storage";

interface Props {
  medicines: Medicine[];
  logs: Logs;
  now: Now;
  onSave: (next: Medicine[]) => void;
}

const MAX_MEDICINES = 40;
const MAX_TIMES = 8;

export default function MedicinesView({ medicines, logs, now, onSave }: Props) {
  // null = no form, "new" = adding, otherwise the id being edited.
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [times, setTimes] = useState<string[]>([]);
  const [timeInput, setTimeInput] = useState("08:00");
  const [start, setStart] = useState(now.date);
  const [error, setError] = useState("");
  const [stopping, setStopping] = useState<string | null>(null);

  const current = medicines.filter((m) => !m.archived);
  const stopped = medicines.filter((m) => m.archived);
  const editedMed = editing && editing !== "new" ? medicines.find((m) => m.id === editing) : undefined;

  function open(m?: Medicine) {
    setError("");
    setEditing(m ? m.id : "new");
    setName(m?.name ?? "");
    setDose(m?.dose ?? "");
    setTimes(m?.times ?? []);
    setStart(m?.start ?? now.date);
    setTimeInput("08:00");
  }

  function addTime() {
    if (!isTime(timeInput)) return setError("Pick a time first.");
    if (times.includes(timeInput)) return setError("That time is already in the list.");
    if (times.length >= MAX_TIMES) return setError(`Up to ${MAX_TIMES} times a day.`);
    setError("");
    setTimes([...times, timeInput].sort());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Enter the name of the medicine.");
    if (times.length === 0) return setError("Add at least one time of day.");
    if (!editedMed) {
      if (!isIso(start) || start > now.date) return setError("Pick a start date that is today or earlier.");
      if (medicines.length >= MAX_MEDICINES) return setError("That is the maximum number of medicines.");
      onSave([...medicines, { id: newId(), name: clean, dose: dose.trim(), times, start, archived: false }]);
    } else {
      const sameTimes = times.join() === editedMed.times.join();
      const edited = { ...editedMed, name: clean, dose: dose.trim() };
      const replaced = sameTimes ? [edited] : changeTimes(edited, times, logs, now.date, newId());
      onSave(medicines.flatMap((m) => (m.id === editedMed.id ? replaced : [m])));
    }
    setEditing(null);
  }

  function stop(m: Medicine) {
    onSave(medicines.map((x) => (x.id === m.id ? { ...x, end: archiveEnd(x, logs, now.date), archived: true } : x)));
    setStopping(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="meds-title" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="meds-title" className="text-2xl font-bold">
            Your medicines
          </h2>
          {editing === null && (
            <button type="button" onClick={() => open()} className="btn btn-primary min-h-12">
              Add a medicine
            </button>
          )}
        </div>

        {editing !== null && (
          <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-5" noValidate>
            <h3 className="text-xl font-bold">{editedMed ? "Edit medicine" : "New medicine"}</h3>
            <label className="flex flex-col gap-1.5 font-semibold">
              Name
              <input className="field font-normal" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            </label>
            <label className="flex flex-col gap-1.5 font-semibold">
              Dose (optional)
              <input className="field font-normal" value={dose} maxLength={40} placeholder="For example 500 mg" onChange={(e) => setDose(e.target.value)} autoComplete="off" />
            </label>
            <div className="flex flex-col gap-2">
              <span className="font-semibold">Times each day</span>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {times.map((t) => (
                  <li key={t} className="flex items-center gap-1 rounded-full border border-line-strong py-1 pr-1 pl-4">
                    {t}
                    <button type="button" aria-label={`Remove ${t}`} onClick={() => setTimes(times.filter((x) => x !== t))} className="grid size-9 place-items-center rounded-full text-lg text-muted hover:text-ink">
                      {"×"}
                    </button>
                  </li>
                ))}
                {times.length === 0 && <li className="text-muted">No times yet.</li>}
              </ul>
              <div className="flex gap-2">
                <input type="time" aria-label="Time to add" className="field min-w-0 flex-1" value={timeInput} onChange={(e) => setTimeInput(e.target.value)} />
                <button type="button" onClick={addTime} className="btn btn-ghost min-h-12">
                  Add time
                </button>
              </div>
              {editedMed && <p className="text-sm text-muted">Changing the times starts a new schedule today, or tomorrow if you already marked a dose today. Earlier days keep the old times.</p>}
            </div>
            {!editedMed && (
              <label className="flex flex-col gap-1.5 font-semibold">
                Start date
                <input type="date" className="field font-normal" value={start} max={now.date} onChange={(e) => setStart(e.target.value)} />
                <span className="text-sm font-normal text-muted">Days from the start date with no mark count as missed, so pick the day you really started.</span>
              </label>
            )}
            {error && (
              <p role="alert" className="text-base">
                {error}
              </p>
            )}
            <div className="flex gap-3">
              <button type="submit" className="btn btn-primary min-h-12 flex-1">
                {editedMed ? "Save changes" : "Add medicine"}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost min-h-12 flex-1">
                Cancel
              </button>
            </div>
          </form>
        )}

        {current.length === 0 && editing === null && <p className="text-muted">No medicines yet. Add one to start logging.</p>}
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {current.map((m) => (
            <li key={m.id} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-lg font-bold break-words">
                {m.name}
                {m.dose && <span className="font-normal text-muted"> {m.dose}</span>}
              </p>
              <p className="text-muted">{m.times.join(", ")}</p>
              <div className="mt-3 flex gap-3">
                <button type="button" onClick={() => open(m)} className="btn btn-ghost min-h-11 flex-1">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => (stopping === m.id ? stop(m) : setStopping(m.id))}
                  onBlur={() => setStopping(null)}
                  className="btn btn-ghost min-h-11 flex-1"
                >
                  {stopping === m.id ? "Tap again to stop" : "Stop"}
                </button>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">Stopping a medicine keeps its history. It just stops asking for doses.</p>
      </section>

      {stopped.length > 0 && (
        <section aria-labelledby="stopped-title" className="flex flex-col gap-2">
          <h2 id="stopped-title" className="text-xl font-bold">
            Stopped
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-muted">
            {stopped.map((m) => (
              <li key={m.id} className="break-words">
                {m.name}
                {m.dose ? ` ${m.dose}` : ""}, {m.times.join(", ")}, {m.start} to {m.end ?? "now"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

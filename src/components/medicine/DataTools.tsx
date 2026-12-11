import { useState } from "react";
import type { Logs, Medicine, Now } from "../../lib/medicine/types";
import { toCsv } from "../../lib/medicine/export";

interface Props {
  medicines: Medicine[];
  logs: Logs;
  now: Now;
  onDeleteAll: () => void;
}

export default function DataTools({ medicines, logs, now, onDeleteAll }: Props) {
  const [confirming, setConfirming] = useState(false);

  function download() {
    const blob = new Blob([toCsv(medicines, logs, now)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicine-log-${now.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const empty = medicines.length === 0;
  return (
    <section aria-labelledby="data-title" className="rounded-2xl border border-line bg-card p-5">
      <h2 id="data-title" className="text-xl font-bold">
        Your data
      </h2>
      <p className="mt-2 text-muted">
        Everything is saved in your account, so it shows up on any device you sign in on. The CSV has one row for every dose, including missed ones, which is handy to show your doctor.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={download} disabled={empty} className="btn btn-primary min-h-12 flex-1 disabled:opacity-40">
          Download as CSV
        </button>
        <button
          type="button"
          disabled={empty}
          onClick={() => {
            if (confirming) {
              onDeleteAll();
              setConfirming(false);
            } else setConfirming(true);
          }}
          onBlur={() => setConfirming(false)}
          className="btn btn-ghost min-h-12 flex-1 disabled:opacity-40"
        >
          {confirming ? "Tap again to delete everything" : "Delete all data"}
        </button>
      </div>
    </section>
  );
}

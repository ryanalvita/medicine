import { useEffect, useState } from "react";
import { onUser, signIn, type User } from "../../lib/account";
import { nowOf } from "../../lib/medicine/dates";
import { useMedicineData } from "./useMedicineData";
import TodayView from "./TodayView";
import OverviewView from "./OverviewView";
import MedicinesView from "./MedicinesView";
import DataTools from "./DataTools";

type Tab = "today" | "overview" | "medicines" | "data";
const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "overview", label: "Overview" },
  { id: "medicines", label: "Medicines" },
  { id: "data", label: "Data" },
];

/** Same height as the loaded tool, so the page does not jump when the data loads. */
function Placeholder() {
  return <div aria-busy="true" className="min-h-[36rem] rounded-2xl border border-line bg-card" />;
}

export default function MedicineLog() {
  // undefined while Firebase is still checking whether someone is signed in.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [signInError, setSignInError] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [now, setNow] = useState(() => nowOf());
  const [date, setDate] = useState(() => nowOf().date);
  const data = useMedicineData(user);

  useEffect(() => onUser(setUser), []);

  // The clock moves on: due and missed doses are worked out from it.
  useEffect(() => {
    const t = setInterval(() => setNow(nowOf()), 30_000);
    return () => clearInterval(t);
  }, []);

  async function handleSignIn() {
    setSignInError(false);
    try {
      await signIn();
    } catch (err) {
      // Closing the popup is not an error worth showing.
      const code = (err as { code?: string }).code;
      if (code !== "auth/popup-closed-by-user") {
        console.error("Sign-in failed:", code ?? err);
        setSignInError(true);
      }
    }
  }

  if (user === undefined) return <Placeholder />;

  if (user === null) {
    return (
      <div className="flex max-w-xl flex-col items-start gap-4 rounded-2xl border border-line bg-card p-6 md:p-8">
        <h2 className="text-2xl font-bold">Sign in to see your log</h2>
        <p className="text-muted">Sign in with Google to keep your medicine log in your account. Only you can see it, and it shows up on any device you sign in on.</p>
        <button type="button" onClick={handleSignIn} className="btn btn-primary min-h-12">
          Sign in with Google
        </button>
        {signInError && (
          <p role="alert" className="text-base">
            Signing in did not work. Check your connection, allow popups for this site, and try again.
          </p>
        )}
      </div>
    );
  }

  if (data.loadFailed) {
    return (
      <p role="alert" className="max-w-3xl rounded-xl border border-line-strong bg-card p-4">
        Your log could not be loaded. Check your connection and reload the page.
      </p>
    );
  }

  if (!data.ready) return <Placeholder />;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {data.saveFailed && (
        <p role="alert" className="rounded-xl border border-line-strong bg-card p-4">
          Your last change could not be saved. Check your connection; it saves again with your next change.
        </p>
      )}
      <div role="tablist" aria-label="Sections" className="flex gap-1 overflow-x-auto rounded-full border border-line bg-card p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="tab-panel"
            onClick={() => setTab(t.id)}
            className={`min-h-11 flex-1 cursor-pointer rounded-full px-2 text-base font-semibold whitespace-nowrap sm:px-4 ${tab === t.id ? "bg-accent-soft text-ink" : "text-muted hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-6">
        {tab === "today" && (
          <TodayView medicines={data.medicines} logs={data.logs} now={now} date={date} onDate={setDate} onMark={data.setMark} onGoMedicines={() => setTab("medicines")} />
        )}
        {tab === "overview" && (
          <OverviewView
            medicines={data.medicines}
            logs={data.logs}
            now={now}
            onOpenDay={(d) => {
              setDate(d);
              setTab("today");
            }}
          />
        )}
        {tab === "medicines" && <MedicinesView medicines={data.medicines} logs={data.logs} now={now} onSave={data.saveMedicines} />}
        {tab === "data" && <DataTools medicines={data.medicines} logs={data.logs} now={now} onDeleteAll={data.deleteAll} />}
      </div>
      <p className="text-sm text-muted">
        Saved to your account, <span className="font-medium text-ink">{user.email}</span>.
      </p>
    </div>
  );
}

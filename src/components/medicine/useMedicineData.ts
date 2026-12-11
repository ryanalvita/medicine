import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "../../lib/account";
import { loadUserData, saveUserData } from "../../lib/account";
import type { Logs, Mark, Medicine } from "../../lib/medicine/types";
import { yearOf } from "../../lib/medicine/dates";
import { CONFIG_ID, cleanLogs, cleanMedicines, yearDocId, yearLogs, yearsToLoad } from "../../lib/medicine/storage";

/** Loads and saves the signed-in person's medicines and dose marks. */
export function useMedicineData(user: User | null | undefined) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [logs, setLogs] = useState<Logs>({});
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // The latest values, so an action never works from a stale render.
  const medsRef = useRef<Medicine[]>([]);
  const logsRef = useRef<Logs>({});
  const years = useRef<Set<number>>(new Set());

  const persist = useCallback((write: Promise<void>) => {
    write.then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    );
  }, []);

  useEffect(() => {
    setReady(false);
    setLoadFailed(false);
    medsRef.current = [];
    logsRef.current = {};
    years.current = new Set();
    setMedicines([]);
    setLogs({});
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const meds = cleanMedicines(await loadUserData(CONFIG_ID));
        const wanted = yearsToLoad(meds, new Date().getFullYear());
        const docs = await Promise.all(wanted.map((y) => loadUserData(yearDocId(y))));
        if (cancelled) return;
        const merged: Logs = {};
        docs.forEach((d) => Object.assign(merged, cleanLogs(d)));
        wanted.forEach((y) => years.current.add(y));
        medsRef.current = meds;
        logsRef.current = merged;
        setMedicines(meds);
        setLogs(merged);
        setReady(true);
      } catch {
        if (!cancelled) setLoadFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  /** Mark a dose Taken or Skipped, or clear the mark (null). */
  const setMark = useCallback(
    (date: string, key: string, mark: Mark | null) => {
      const next: Logs = { ...logsRef.current };
      const day = { ...(next[date] ?? {}) };
      if (mark) day[key] = mark;
      else delete day[key];
      if (Object.keys(day).length) next[date] = day;
      else delete next[date];
      logsRef.current = next;
      setLogs(next);
      const year = yearOf(date);
      persist(saveUserData(yearDocId(year), yearLogs(next, year)));
    },
    [persist],
  );

  /** Replace the list of medicines. Loads earlier years first if a new start date reaches back to them. */
  const saveMedicines = useCallback(
    async (next: Medicine[]) => {
      medsRef.current = next;
      setMedicines(next);
      try {
        const missing = yearsToLoad(next, new Date().getFullYear()).filter((y) => !years.current.has(y));
        if (missing.length) {
          const docs = await Promise.all(missing.map((y) => loadUserData(yearDocId(y))));
          const merged = { ...logsRef.current };
          docs.forEach((d) => Object.assign(merged, cleanLogs(d)));
          missing.forEach((y) => years.current.add(y));
          logsRef.current = merged;
          setLogs(merged);
        }
        await saveUserData(CONFIG_ID, { medicines: next });
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    },
    [],
  );

  /** Remove every medicine and mark from the account. */
  const deleteAll = useCallback(async () => {
    const wanted = [...years.current];
    medsRef.current = [];
    logsRef.current = {};
    setMedicines([]);
    setLogs({});
    try {
      await saveUserData(CONFIG_ID, { medicines: [] });
      await Promise.all(wanted.map((y) => saveUserData(yearDocId(y), { days: {} })));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, []);

  return { medicines, logs, ready, loadFailed, saveFailed, setMark, saveMedicines, deleteAll };
}

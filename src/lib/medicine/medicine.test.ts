import { describe, expect, it } from "vitest";
import type { Logs, Medicine } from "./types";
import { addDays, daysBetween, isIso, monthGrid, nowOf } from "./dates";
import { archiveEnd, changeTimes, dayStatus, doseKey, dosesOn, statusOf } from "./schedule";
import { perMedicine, rangeCounts, recentProblems, statusOfDay, streaks } from "./stats";
import { cleanLogs, cleanMedicines, yearLogs, yearsToLoad } from "./storage";
import { toCsv } from "./export";

const med = (over: Partial<Medicine> = {}): Medicine => ({
  id: "a",
  name: "Metformin",
  dose: "500 mg",
  times: ["08:00", "20:00"],
  start: "2026-12-01",
  archived: false,
  ...over,
});
const taken = (iso: string, id = "a", times = ["08:00", "20:00"]): Logs => ({
  [iso]: Object.fromEntries(times.map((t) => [doseKey(id, t), { s: "t" as const, at: t }])),
});
const NOW = { date: "2026-12-11", time: "12:00" };

describe("dates", () => {
  it("adds days across month and year ends and counts the difference", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-12-01", "2026-12-11")).toBe(10);
  });
  it("validates dates", () => {
    expect(isIso("2026-02-29")).toBe(false);
    expect(isIso("2028-02-29")).toBe(true);
    expect(isIso("2026-1-1")).toBe(false);
  });
  it("builds Monday-first month grids", () => {
    const g = monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
    expect(g[0][0]).toBe("2026-11-30");
    expect(g[0][1]).toBe("2026-12-01");
    expect(g.at(-1)!.at(-1)).toBe("2027-01-03");
    expect(g.every((w) => w.length === 7)).toBe(true);
  });
  it("reads the local date and time", () => {
    expect(nowOf(new Date(2026, 11, 5, 9, 7))).toEqual({ date: "2026-12-05", time: "09:07" });
  });
});

describe("schedule", () => {
  it("lists doses in time order inside start and end", () => {
    const meds = [med(), med({ id: "b", name: "Aspirin", times: ["08:00"], start: "2026-12-05", end: "2026-12-08" })];
    expect(dosesOn(meds, "2026-11-30")).toEqual([]);
    expect(dosesOn(meds, "2026-12-02").map((d) => d.time)).toEqual(["08:00", "20:00"]);
    expect(dosesOn(meds, "2026-12-06").map((d) => d.name)).toEqual(["Aspirin", "Metformin", "Metformin"]);
    expect(dosesOn(meds, "2026-12-09").map((d) => d.name)).toEqual(["Metformin", "Metformin"]);
  });
  it("derives missed, due and upcoming from the clock", () => {
    const [morning, evening] = dosesOn([med()], "2026-12-11");
    expect(statusOf(morning, "2026-12-11", {}, NOW)).toBe("due");
    expect(statusOf(evening, "2026-12-11", {}, NOW)).toBe("upcoming");
    expect(statusOf(morning, "2026-12-10", {}, NOW)).toBe("missed");
    expect(statusOf(morning, "2026-12-12", {}, NOW)).toBe("upcoming");
  });
  it("uses the mark when there is one", () => {
    const [morning] = dosesOn([med()], "2026-12-10");
    expect(statusOf(morning, "2026-12-10", taken("2026-12-10"), NOW)).toBe("taken");
    expect(statusOf(morning, "2026-12-10", { "2026-12-10": { [morning.key]: { s: "s" } } }, NOW)).toBe("skipped");
  });
  it("colors a day", () => {
    expect(dayStatus([])).toBe("none");
    expect(dayStatus(["taken", "taken"])).toBe("complete");
    expect(dayStatus(["taken", "upcoming"])).toBe("pending");
    expect(dayStatus(["taken", "missed"])).toBe("partial");
    expect(dayStatus(["skipped", "missed"])).toBe("missed");
    expect(dayStatus(["due", "upcoming"])).toBe("pending");
  });
  it("ends a stopped medicine yesterday, or today if it was already marked today", () => {
    expect(archiveEnd(med(), {}, "2026-12-11")).toBe("2026-12-10");
    expect(archiveEnd(med(), taken("2026-12-11", "a", ["08:00"]), "2026-12-11")).toBe("2026-12-11");
    expect(archiveEnd(med({ start: "2026-12-11" }), {}, "2026-12-11")).toBe("2026-12-11");
  });
});

describe("changeTimes", () => {
  it("edits in place when there is no history yet", () => {
    const m = med({ start: "2026-12-11" });
    expect(changeTimes(m, ["09:00"], {}, "2026-12-11", "n")).toEqual([{ ...m, times: ["09:00"] }]);
  });
  it("starts the new schedule tomorrow if a dose was already marked today, so no day has both", () => {
    const logs = taken("2026-12-11", "a", ["08:00"]);
    const [old, next] = changeTimes(med(), ["09:00"], logs, "2026-12-11", "n");
    expect(old.end).toBe("2026-12-11");
    expect(next.start).toBe("2026-12-12");
    expect(dosesOn([old, next], "2026-12-11").map((d) => d.time)).toEqual(["08:00", "20:00"]);
    expect(dosesOn([old, next], "2026-12-12").map((d) => d.time)).toEqual(["09:00"]);
  });
  it("ends the old schedule and starts a new one today when there is history", () => {
    const [old, next] = changeTimes(med(), ["09:00"], {}, "2026-12-11", "n");
    expect(old).toMatchObject({ id: "a", end: "2026-12-10", archived: true, times: ["08:00", "20:00"] });
    expect(next).toMatchObject({ id: "n", start: "2026-12-11", archived: false, times: ["09:00"], name: "Metformin" });
    expect("end" in next).toBe(false);
    // The past keeps the old times and marks, the future uses the new time.
    expect(dosesOn([old, next], "2026-12-10").map((d) => d.time)).toEqual(["08:00", "20:00"]);
    expect(dosesOn([old, next], "2026-12-11").map((d) => d.time)).toEqual(["09:00"]);
  });
});

describe("stats", () => {
  const meds = [med()];
  it("counts adherence over a range, ignoring doses that can still change", () => {
    const logs: Logs = { ...taken("2026-12-10"), "2026-12-09": { [doseKey("a", "08:00")]: { s: "t" }, [doseKey("a", "20:00")]: { s: "s" } } };
    // 2026-12-08 and earlier back to start: missed. 12-11 morning is due (not decided).
    const c = rangeCounts(meds, logs, NOW, 3);
    expect(c).toEqual({ taken: 3, skipped: 1, missed: 0, pct: 75 });
    expect(rangeCounts(meds, {}, { date: "2026-12-01", time: "00:00" }, 1).pct).toBeNull();
  });
  it("counts per medicine and skips medicines with nothing decided", () => {
    const meds2 = [med(), med({ id: "b", name: "Aspirin", times: ["08:00"], start: "2026-12-11" })];
    const out = perMedicine(meds2, taken("2026-12-10"), NOW, 2);
    expect(out.map((m) => m.name)).toEqual(["Metformin"]);
    expect(out[0].pct).toBe(100);
  });
  it("counts streaks of fully taken days", () => {
    const logs: Logs = { ...taken("2026-12-10"), ...taken("2026-12-09"), ...taken("2026-12-07"), ...taken("2026-12-06"), ...taken("2026-12-05") };
    // 12-08 missed breaks the run. Today is still open and does not break.
    expect(streaks([med()], logs, NOW)).toEqual({ current: 2, longest: 3 });
    expect(streaks([], {}, NOW)).toEqual({ current: 0, longest: 0 });
  });
  it("does not let a day without doses break a streak", () => {
    const m = med({ times: ["08:00"], start: "2026-12-01", end: "2026-12-04" });
    const logs: Logs = { ...taken("2026-12-04", "a", ["08:00"]), ...taken("2026-12-03", "a", ["08:00"]) };
    // 12-05 to 12-10 have no doses (ended 12-04) and are skipped; 12-03 and 12-04 were taken; 12-01 and 12-02 were missed.
    expect(streaks([m], logs, NOW)).toEqual({ current: 2, longest: 2 });
  });
  it("lists problems newest first", () => {
    const logs: Logs = { "2026-12-10": { [doseKey("a", "08:00")]: { s: "t" }, [doseKey("a", "20:00")]: { s: "s" } } };
    const p = recentProblems(meds, logs, NOW, 3);
    expect(p[0]).toMatchObject({ date: "2026-12-10", time: "20:00", status: "skipped" });
    expect(p[1]).toMatchObject({ date: "2026-12-09", time: "20:00", status: "missed" });
    expect(statusOfDay(meds, logs, "2026-12-10", NOW)).toBe("partial");
  });
});

describe("storage", () => {
  it("cleans medicines and drops bad ones", () => {
    const raw = {
      medicines: [
        { id: "a", name: "  Metformin ", dose: "500 mg", times: ["20:00", "08:00", "08:00", "25:00"], start: "2026-12-01", end: "2026-11-01", archived: false },
        { id: "bad id", name: "x", times: ["08:00"], start: "2026-12-01" },
        { id: "b", name: "", times: ["08:00"], start: "2026-12-01" },
        { id: "c", name: "NoTimes", times: ["99:99"], start: "2026-12-01" },
        { id: "d", name: "BadDate", times: ["08:00"], start: "2026-13-01" },
        "junk",
      ],
    };
    const out = cleanMedicines(raw);
    expect(out).toEqual([{ id: "a", name: "Metformin", dose: "500 mg", times: ["08:00", "20:00"], start: "2026-12-01", archived: false }]);
    expect(cleanMedicines(null)).toEqual([]);
    expect(cleanMedicines({ medicines: "x" })).toEqual([]);
  });
  it("cleans logs", () => {
    const raw = { days: { "2026-12-10": { "a@08:00": { s: "t", at: "08:05" }, "a@8:00": { s: "t" }, "a@20:00": { s: "x" } }, "nope": { "a@08:00": { s: "t" } } } };
    expect(cleanLogs(raw)).toEqual({ "2026-12-10": { "a@08:00": { s: "t", at: "08:05" } } });
    expect(cleanLogs(undefined)).toEqual({});
  });
  it("splits logs by year and finds the years to load", () => {
    const logs: Logs = { ...taken("2026-12-10"), ...taken("2025-12-31") };
    expect(Object.keys(yearLogs(logs, 2026).days)).toEqual(["2026-12-10"]);
    expect(yearsToLoad([med({ start: "2024-05-01" })], 2026)).toEqual([2024, 2025, 2026]);
    expect(yearsToLoad([], 2026)).toEqual([2026]);
  });
});

describe("csv", () => {
  it("writes one row per decided dose, newest first, and guards formulas", () => {
    const m = med({ name: "=SUM(A1)", start: "2026-12-10", times: ["08:00"] });
    const logs: Logs = { "2026-12-10": { [doseKey("a", "08:00")]: { s: "t", at: "08:03" } } };
    const lines = toCsv([m], logs, NOW).split("\n");
    expect(lines[0]).toBe("Date,Time,Medicine,Dose,Status,Marked at");
    expect(lines[1]).toBe("2026-12-11,08:00,'=SUM(A1),500 mg,due,");
    expect(lines[2]).toBe("2026-12-10,08:00,'=SUM(A1),500 mg,taken,08:03");
    expect(toCsv([], {}, NOW)).toBe("Date,Time,Medicine,Dose,Status,Marked at");
  });
});

export interface Medicine {
  id: string;
  name: string;
  /** Free text such as "500 mg". Not interpreted. */
  dose: string;
  /** Times of day, "HH:mm", sorted and unique. */
  times: string[];
  /** First day it is due, "YYYY-MM-DD" (local date). */
  start: string;
  /** Last day it is due. Set when a medicine is stopped. */
  end?: string;
  /** Hidden from the list of current medicines. History is kept. */
  archived: boolean;
}

/** What Ryan tapped. A dose with no mark is Missed, Due or Upcoming, worked out from the clock. */
export interface Mark {
  s: "t" | "s"; // taken, skipped
  /** Time of day the mark was made, "HH:mm". */
  at?: string;
}

/** date ("YYYY-MM-DD") -> dose key ("<medicine id>@HH:mm") -> mark */
export type Logs = Record<string, Record<string, Mark>>;

export interface Dose {
  medId: string;
  name: string;
  dose: string;
  time: string;
  key: string;
}

export type Status = "taken" | "skipped" | "missed" | "due" | "upcoming";
/** The colour of one calendar day. */
export type DayStatus = "none" | "pending" | "complete" | "partial" | "missed";

/** The clock, passed in so the logic is testable. */
export interface Now {
  date: string;
  time: string;
}

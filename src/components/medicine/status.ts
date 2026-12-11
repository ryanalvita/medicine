import type { DayStatus, Status } from "../../lib/medicine/types";

// Fixed status colors, never the accent. White text on the 700 shades is above 4.5:1.
export const STATUS_LABEL: Record<Status, string> = {
  taken: "Taken",
  skipped: "Skipped",
  missed: "Missed",
  due: "Due",
  upcoming: "Upcoming",
};

export const STATUS_BADGE: Record<Status, string> = {
  taken: "bg-emerald-700 text-white",
  skipped: "bg-amber-400 text-black",
  missed: "bg-red-700 text-white",
  due: "border border-line-strong text-ink",
  upcoming: "border border-line text-muted",
};

export const DAY_CELL: Record<DayStatus, string> = {
  none: "border border-line text-muted",
  pending: "border border-line-strong text-ink",
  complete: "bg-emerald-700 text-white",
  partial: "bg-amber-400 text-black",
  missed: "bg-red-700 text-white",
};

export const DAY_GLYPH: Record<DayStatus, string> = { none: "", pending: "", complete: "✓", partial: "!", missed: "×" };

export const DAY_LABEL: Record<DayStatus, string> = {
  none: "no doses",
  pending: "not finished yet",
  complete: "all taken",
  partial: "some not taken",
  missed: "none taken",
};

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));

interface Props {
  /** "HH:mm", 24 hour. */
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the whole field; the selects are named "<label> hour" and "<label> minute". */
  label: string;
  className?: string;
}

/**
 * Time of day in 24 hour format. A native <input type="time"> shows AM/PM or 24 hour depending on the
 * device's language settings and a page cannot override it, so this uses two selects.
 */
export default function TimeField({ value, onChange, label, className = "" }: Props) {
  const [h = "00", m = "00"] = value.split(":");
  const cls = "h-14 min-w-0 flex-1 rounded-xl border border-line-strong bg-bg px-3 text-base text-ink focus:outline-none focus:ring-2 focus:ring-accent";
  return (
    <div role="group" aria-label={label} className={`flex items-center gap-2 ${className}`}>
      <select aria-label={`${label} hour`} className={cls} value={h} onChange={(e) => onChange(`${e.target.value}:${m}`)}>
        {HOURS.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <span aria-hidden="true" className="font-semibold">
        :
      </span>
      <select aria-label={`${label} minute`} className={cls} value={m} onChange={(e) => onChange(`${h}:${e.target.value}`)}>
        {MINUTES.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}

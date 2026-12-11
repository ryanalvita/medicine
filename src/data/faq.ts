import { SITE } from "../config/site";

export interface FAQItem {
  /** Used as the anchor, for example /faq/#feedback. */
  id?: string;
  q: string;
  /** Plain text. Used for the FAQPage structured data and as the visible answer. */
  a: string;
  /** Optional rich HTML shown instead of `a` (lists, links). Keep it equivalent to `a`. */
  body?: string;
  cta?: { label: string; href: string };
}

// One list feeds the home FAQ, the /faq page and the FAQPage structured data.
export const FAQ_ITEMS: FAQItem[] = [
  {
    id: "what-is-it",
    q: "What is Medicine Log?",
    a: "A free tool for keeping track of whether you take your medicine. You add your medicines and the times you take them, tap each dose as Taken or Skip, and see your adherence over time on a calendar. You sign in with your Google account, so your log shows up on any device.",
  },
  {
    id: "how-to-log",
    q: "How do I log a dose?",
    a: "Add a medicine with the times of day you take it. Each dose then appears on the Today tab. Press Taken when you take it, or Skip if you decide not to. Taken saves the current time; click the time next to Taken to change it if you took it at another time. Press Undo to take a mark back. Use the arrows or the date to go to an earlier day and fix it.",
  },
  {
    id: "missed",
    q: "What counts as missed?",
    a: "A dose from a past day with no mark is missed. A dose from today whose time has passed shows as Due and only becomes missed when the day is over. Skipped is a dose you marked Skip yourself. Adherence is taken doses out of taken, skipped and missed, and doses still to come today are not counted.",
  },
  {
    id: "reminders",
    q: "Does it send reminders?",
    a: "No. It only records and shows your history, so keep using your calendar or phone alarm to remind you. Reminders may come later.",
  },
  {
    id: "phone",
    q: "Can I use it on my phone?",
    a: "Yes. The site is made for phones, with large buttons. In your phone browser you can add it to your home screen to open it like an app.",
  },
  {
    id: "change-times",
    q: "What happens to my history when I change a medicine?",
    a: "Changing the name or dose updates it everywhere. Changing the times starts a new schedule from today, and earlier days keep the old times, so your history does not change. Stopping a medicine keeps its history and just stops asking for new doses.",
  },
  {
    id: "privacy",
    q: "Is my log private?",
    a: "Your log is saved to your Google account in Google Firebase, and the rules only let you read and write your own data. There are no ads or analytics. You can download everything as a CSV file or delete all of it from the Data tab.",
  },
  {
    id: "export",
    q: "Can I download my log?",
    a: "Yes. On the Data tab, Download as CSV gives one row for every dose with its date, time, medicine and status, including missed doses. It works in Excel and Google Sheets and is handy to show your doctor.",
  },
  {
    id: "medical-advice",
    q: "Is this medical advice?",
    a: "No. Medicine Log records what you tap. It does not know your medicines, tell you what or when to take, or warn about interactions. Follow your doctor or pharmacist, and do not rely on this tool alone for medicine you cannot afford to miss.",
  },
  {
    id: "feedback",
    q: "How do I send feedback or report a bug?",
    a: "Open an issue on GitHub, or send an email. Feature ideas are welcome too.",
    cta: { label: "Open an issue on GitHub", href: SITE.links.issues },
  },
  {
    id: "support",
    q: "How can I support this project?",
    a: "The tool stays free and ad-free. If it saved you time, you can buy me a coffee or share it with someone who might find it useful.",
    cta: { label: "Buy me a coffee", href: SITE.links.coffee },
  },
];

// Everything that changes from one site to the next lives in this file.
// The list of all tools is shared and lives in src/config/tools.ts.

export const SITE = {
  name: "Medicine", // the subdomain words: navbar, "More tools" and og:site_name all use it
  url: "https://medicine.ryanalvita.com", // no trailing slash
  title: "Medicine Log: Medication Tracker with Adherence Calendar",
  description:
    "Free medicine log. Tap each dose as taken or skipped, then see your adherence, streaks and missed doses on a calendar. Sign in with Google.",

  // The single number that sets the accent color of the whole site (OKLCH hue, 0 to 360).
  // 317 = purple (portfolio), 250 = blue (Windrose), 155 = green (Bank PDF to Sheet), 25 = red (Blood Test Log),
  // 235 = grey-blue (Appendix), 195 = teal (Medicine Log).
  accentHue: 195,

  // Main navigation, left to right. "More tools" and the theme toggle are added by the header.
  nav: [
    { label: "Home", href: "/" },
    { label: "Log", href: "/log/" },
    { label: "FAQ", href: "/faq/" },
  ],

  hero: {
    eyebrow: "Free medicine tracker",
    headlineBefore: "Know if you took\nyour ",
    headlineHighlight: "medicine",
    headlineAfter: ".",
    subtitle:
      "Tap each dose as taken or skipped, then see how often you take your medicine over time. Sign in with Google, your log stays private.",
    primaryCta: { label: "Open your log", href: "/log/" },
    secondaryCta: { label: "Read the FAQ", href: "/faq/" },
  },

  author: {
    name: "Ryan Alvita",
    url: "https://ryanalvita.com",
  },

  links: {
    issues: "https://github.com/ryanalvita/medicine/issues",
    coffee: "https://buymeacoffee.com/ryanalvita",
    email: "mailto:ryanalvita@gmail.com",
  },
};

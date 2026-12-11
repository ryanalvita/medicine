# Medicine Log

A free web tool to keep track of whether you take your medicine. Add your medicines and the times of day, tap each dose as Taken or Skip, and see adherence, streaks and missed doses over time. Live at https://medicine.ryanalvita.com.

- Mobile first: large buttons, one tap per dose, installable to the home screen (web manifest and a no-cache service worker).
- Users sign in with Google (Firebase Auth). Data is stored per user in Firestore: the medicines at `users/{uid}/sites/medicine` and the dose marks in one document per year at `users/{uid}/sites/medicine-<year>`. `firestore.rules` lets each user read and write only their own data (it is the same rule as Blood Test Log). No analytics.
- Only Taken and Skipped are stored. Missed, Due and Upcoming are worked out from the clock, so changing a schedule never rewrites history.
- It does not send reminders, has no drug database and is not medical advice.
- Download everything as CSV. There is no import.

Built from the shared `site-template` (Astro, Tailwind v4, one accent hue: teal, 195). The shared parts are kept in sync with `~/dev/site-template/scripts/sync.mjs` (see `.site-template`).

## Develop

```
npm install
cp .env.example .env   # fill in the Firebase web config
npm run dev
npm test               # logic tests (schedule, status, stats, storage, CSV)
npm run build
npm run verify         # checks dist/ (SEO, JSON-LD, sitemap, em dashes)
```

### Develop without Google

The Firebase emulators give a fake sign-in and a throwaway database, so no real account or data is involved (needs Java 21 or newer):

```
npx firebase-tools emulators:start --only auth,firestore --project demo-medicine   # terminal 1
PUBLIC_USE_EMULATOR=1 npm run dev                                                   # terminal 2
```

Click "Sign in with Google", then "Add new account" and "Auto-generate user information". Data is wiped when the emulators stop. `firestore.rules` is enforced, so the privacy rule is tested too. The flag only works in `npm run dev`, never in a build.

The logic lives in `src/lib/medicine/` and the interface in `src/components/medicine/`.

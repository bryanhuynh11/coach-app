# Log

Newest first. Each entry: what was planned, what changed, what's next.

## 2026-12-07 — Session 4: game layer, check-in, combo caller (Week 4/5 sprint)
**Plan:** Bring the best parts of the /coach-beta UI into the real app so there's one version, without touching accounts or the AI coach.

**Decisions**
- XP, rank and streak come only from logged sessions (`lib/gamify.ts`): 20 XP for showing up, the work done, +25 for a clean session, and a bonus for harder levels. The coach never awards anything.
- The recovery check-in is a fixed rule (`lib/checkin.ts`): sleep, soreness and energy (1–5) → readiness 0–100 → full, normal or easy-day advice. It advises; it doesn't block logging.
- Combo calls use the standard 1–6 punch numbers. Levels add slips/rolls/kicks, then teeps/sprawls/level changes. Calls stop in the last 3 seconds of a round.

**Built**
- Top bar with level badge, rank, XP to next level and streak (`components/Hud.tsx`)
- Level-up screen when a ladder unlocks (`components/LevelUp.tsx`); "On target" button to fill sets quickly
- Recovery check-in with a readiness gauge (`components/CheckIn.tsx`), saved per day in `checkins` (synced with the rest of the state)
- 12-week training-days grid (`components/Heatmap.tsx`)
- Combo caller in the Timer with on-screen and spoken calls (`lib/combos.ts`)
- Fight-night restyle: red/gold palette, Oswald + Barlow
- 8 new tests (30 total, all passing); type-check and static build clean; checked desktop and phone layouts in a headless browser

**Next**
- Retire /coach-beta now that its main features live here
- Show and tell feedback into `docs/feedback.md`; final portfolio reflection by Dec 13
## 2026-11-22 — Session 2c: "Application error" after deploy
- Safari showed "Application error: a client-side exception" after the sign-in deploy. Cause: Safari kept the earlier cached page, which asks for code files (e.g. `page-1e96e…js`) that the new deploy deleted; GitHub Pages returned 404 for them.
- Fixes: restored every old `/coach/_next` file from the portfolio's git history; `deploy-portfolio.sh` now copies over the old build instead of deleting it; added `app/global-error.tsx`, which reloads once automatically and otherwise shows a Reload button and the error text.
- Lesson: on a static host with long browser caching, never delete hashed asset files on deploy.

## 2026-11-22 — Session 2b: sign-in UI, input fixes
- Feedback from using it: clearing "Starting weight" snapped back to 170, and the timer's number boxes snapped to 1. Inputs now keep an empty value while you type.
- Asked for Sign in / Sign up in the top right. Replaced the magic-link bar with `AuthMenu`: email + password sign-up and sign-in, forgot-password flow (handles Supabase's PASSWORD_RECOVERY event), magic link kept as an option. Coach and Plan tabs get a Sign in button when the coach is offline.
- Until Supabase is configured, the buttons open a note that accounts aren't switched on yet.

## 2026-11-22 — Session 2: Milestone 2
**Plan:** Make the app usable by other people (accounts, a coach without an API key) and add three features I'll use daily: round timer, weight trend, weekly program.

**Decisions**
- Supabase instead of Vercel: auth + Postgres + Edge Functions, all callable from the static GitHub Pages site. The anon key ships in the bundle; row-level security is what protects data.
- One `app_state` JSON row per user instead of normalized tables. The whole state is small, and it kept sync to one read on sign-in plus a debounced write. On sign-in the newer copy wins (`pickNewer`).
- The coach function owns the API key, the rules, the model and max tokens. It enforces a per-user daily limit (default 40) so a friend can't run up the bill, and logs tokens and latency per call for cost numbers later.
- Weight → calories is a fixed rule (2-week change in 7-day averages, ±200 kcal steps, max ±600, at most every 14 days, floor of bodyweight × 11). The user taps Apply; the coach can only explain it.
- Program generator: the coach proposes structure as JSON; `parseProgram` treats it as untrusted input, drops unknown days and ladders, caps extras at 2/day, clamps numbers, and fills every ladder item from the current level. If the reply is unusable, the default plan is used.
- Timer cues use Web Audio (no sound files) and the Wake Lock API so the phone screen stays on.

**Built**
- `lib/weight.ts`, `lib/timer.ts`, `lib/program.ts`, `lib/supabase.ts`, `lib/sync.ts`; reworked `coachPrompt.ts`, `coachClient.ts`, `storage.ts`, `nutrition.ts`
- Plan and Timer tabs, bodyweight section in Meals, sign-in bar
- `supabase/migrations/0001_init.sql`, `supabase/functions/coach/index.ts` (type-checked with `deno check`)
- 17 new tests (22 total, all passing); builds with and without Supabase env vars

**Caught in testing**
- My calorie-cap test assumed −600 could always apply, but at 180 lb on a cut the bodyweight × 11 floor binds first. The code was right; the test was wrong.

**Next**
- Create the Supabase project and deploy the function (`docs/SETUP-SUPABASE.md`)
- Hand the app to 2 training partners; log feedback
- M3: coach eval set and usage dashboard

## 2026-11-15 — Session 1: scaffold and v0
**Plan:** Pick the moonshot, scaffold it so it can last through Dec 13, and ship a usable v0.

**Decisions**
- Moonshot: calisthenics/MMA progression app with meal planning and an AI coach.
- Next.js as a static export on GitHub Pages (Vercel wasn't an option). Trade-off: no server, so the coach calls Claude from the browser with a user-supplied key (bring-your-own-key). M2 moves that behind a server function.
- v0 keeps data in localStorage so it works immediately with no sign-up; accounts come in M2.
- Level-ups are deterministic (hit the target reps on every set → unlock the next level). The model explains and motivates; it does not decide progressions. This keeps the core loop testable and the AI's job bounded.
- The coach "learns" in v0 by saving short notes (`NOTE:` lines in its reply) that are fed back into its system prompt.
- Rule-based fallback when no API key is set, so the public demo never breaks.

**Built**
- CLAUDE.md, docs/PLAN.md, this log
- `lib/progressions.ts` (5 ladders, 4–6 levels each), `lib/nutrition.ts`, `lib/coachPrompt.ts`, `lib/fallbackCoach.ts`
- Tracker, Meals and Coach tabs; `lib/coachClient.ts` (browser → Anthropic API)
- Unit tests for level-up logic and nutrition targets

**Next**
- M2: Supabase auth + Postgres, server-side coach call, onboard first 3 users

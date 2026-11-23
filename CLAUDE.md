# CLAUDE.md — Coach App

Read this first every session. Then read `LOG.md` (latest entry at the top) and `docs/PLAN.md`.

## What this is
A calisthenics + MMA conditioning progression app with meal planning and an AI coach.
TCSS 490 Artifact 5 (moonshot). Owner: Bryan Huynh. Final show and tell: Mon Dec 7, 2026. Due Dec 13.

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript. No UI library; plain CSS in `app/globals.css`.
- Static export (`output: "export"`, basePath `/coach`), hosted on GitHub Pages inside the portfolio repo. Deploy with `npm run deploy:portfolio`, then push the portfolio repo. Live at https://bryanhuynh11.github.io/coach/
- **Supabase** (optional at build time): email + password auth (sign up, sign in, password reset; magic link as an option), `app_state` table (one JSON row per user, RLS), and the `coach` Edge Function. Configured by `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. Without them `lib/supabase.ts` exports null and the app runs localStorage-only. Setup: `docs/SETUP-SUPABASE.md`.
- **AI coach, three modes** (`lib/coachClient.ts`): `server` (signed in → Edge Function holds the Anthropic key, daily limit, logs tokens/latency to `coach_usage`), `key` (user's own key from the browser), `offline` (`lib/fallbackCoach.ts`).
- The coach rules exist twice: `lib/coachPrompt.ts` and `supabase/functions/coach/index.ts`. Change both together.

## Layout
- `app/page.tsx` — tabs (Train, Plan, Timer, Meals, Coach), sign-in, local save + debounced cloud sync
- `components/` — one per tab, plus `AuthMenu` (Sign in / Sign up in the top right, modal, password reset)
- `lib/progressions.ts` — skill ladders and the level-up rule. **Single source of truth for exercises.**
- `lib/program.ts` — weekly plan: coach returns JSON, `parseProgram` validates it and fills ladder items from current levels; `defaultProgram` is the fallback
- `lib/weight.ts` — weigh-ins, 7-day average, and the 2-week rule that suggests ±200 kcal
- `lib/nutrition.ts` — targets (with trend adjustment, ±600 cap, floor of bodyweight × 11)
- `lib/timer.ts` — round timer phases and sound cues
- `lib/coachPrompt.ts` — coach rules and athlete context; `lib/storage.ts` — local state, `pickNewer` for sign-in sync; `lib/sync.ts` — Supabase reads/writes
- `supabase/` — `migrations/0001_init.sql`, `functions/coach/index.ts` (Deno)
- `tests/` — `node --test` for everything in `lib/` that has no browser dependency
- `docs/PLAN.md` — milestones; `LOG.md` — dated session log; `docs/feedback.md` — user feedback

## Rules for the agent
- Keep `lib/` pure (no React; browser APIs only in `storage.ts`, Supabase only in `supabase.ts`/`sync.ts`/`coachClient.ts`) so it stays testable.
- Decisions stay deterministic: level-ups (`progressions.ts`), calorie adjustments (`weight.ts`) and which exercise a plan item uses (`program.ts`). The AI coach explains, motivates and proposes plan structure; it never decides unlocks, calories or exercise levels.
- Never trust model output: validate it like user input (see `parseProgram`).
- The coach gives general fitness and nutrition guidance only. It must not diagnose injuries or give medical advice; it tells the user to see a professional for pain or injury.
- Never commit secrets or API keys.
- After each session, add an entry at the top of `LOG.md`: date, what changed, what's next.
- Run `npm run build` and `npm test` before pushing.

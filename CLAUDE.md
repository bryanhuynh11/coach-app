# CLAUDE.md — Coach App

Read this first every session. Then read `LOG.md` (latest entry at the top) and `docs/PLAN.md`.

## What this is
A calisthenics + MMA conditioning progression app with meal planning and an AI coach.
TCSS 490 Artifact 5 (moonshot). Owner: Bryan Huynh. Final show and tell: Mon Dec 7, 2026. Due Dec 13.

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript. No UI library; plain CSS in `app/globals.css`.
- Static export (`output: "export"`, basePath `/coach`), hosted on GitHub Pages inside the portfolio repo: build with `npm run build`, copy `out/` to `bryanhuynh11.github.io/coach/`. Live at https://bryanhuynh11.github.io/coach/
- No server, so the AI coach calls the Anthropic Messages API from the browser (`lib/coachClient.ts`) with a key the user pastes in. The key lives only in that browser's localStorage. Model: `COACH_MODEL` in `lib/coachClient.ts`.
- With no key (or on an API error), the coach falls back to a rule-based reply (`lib/fallbackCoach.ts`) so the live demo never breaks.
- v0 stores all user data in the browser (`localStorage`, see `lib/storage.ts`). Accounts and a database come in Milestone 2.

## Layout
- `app/` — the single page (tabs) and layout
- `components/` — `Tracker`, `Meals`, `Coach` (one per tab)
- `lib/progressions.ts` — the skill ladders and the rule for advancing a level. **Single source of truth for exercises.**
- `lib/nutrition.ts` — calorie/protein targets and meal-prep templates
- `lib/coachPrompt.ts` — builds the coach's system prompt from the user's state
- `tests/` — `node --test` tests for pure logic in `lib/`
- `docs/PLAN.md` — milestones and task breakdown; `LOG.md` — dated session log

## Rules for the agent
- Keep `lib/` pure (no React, no browser APIs except in `storage.ts`) so it stays testable.
- Advancing a level must stay deterministic and live in `lib/progressions.ts`; the AI coach explains and motivates, it does not decide unlocks.
- The coach gives general fitness and nutrition guidance only. It must not diagnose injuries or give medical advice; it tells the user to see a professional for pain or injury.
- Never commit secrets or API keys.
- After each session, add an entry at the top of `LOG.md`: date, what changed, what's next.
- Run `npm run build` and `npm test` before pushing.

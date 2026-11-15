# Log

Newest first. Each entry: what was planned, what changed, what's next.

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

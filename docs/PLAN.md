# Plan — Coach App (Artifact 5 moonshot)

**Goal:** an app real people use to progress in calisthenics and MMA conditioning, with meal plans and an AI coach that learns each user over time.

**Users:** Bryan first, then 5+ friends and gym partners by show and tell.

## Milestones

### M1 — Scaffold + v0 live (Week 6, Nov 15) ✅
- [x] Repo, CLAUDE.md, PLAN.md, LOG.md
- [x] Skill ladders: push, pull, legs, core, conditioning (`lib/progressions.ts`)
- [x] Workout logging with deterministic level-ups
- [x] Calorie/protein targets + meal-prep template
- [x] AI coach chat that sees your levels, recent sessions and saved notes
- [x] Coach "memory": the coach can save short notes about you that feed future replies
- [x] Deployed as a static site on GitHub Pages (bryanhuynh11.github.io/coach)

### M2 — Accounts, server coach, and the features I'll use daily (Week 7, Nov 22)
- [x] Supabase magic-link sign-in; app state syncs per user (RLS); local data migrates on first sign-in
- [x] Coach behind a Supabase Edge Function: no user API key, daily limit, tokens + latency logged
- [x] Round timer (Muay Thai / boxing / MMA presets, bell, 10s warning, screen stays awake)
- [x] Bodyweight log with 7-day average; 2-week rule suggests ±200 kcal on meal targets
- [x] Weekly program generator: coach returns JSON, app validates and fills from current levels
- [ ] Create the Supabase project and deploy the function (`docs/SETUP-SUPABASE.md`)
- [ ] Give the app to 2 training partners; write feedback in `docs/feedback.md`

### M3 — A coach that actually learns (Week 8, by Nov 29)
- [ ] Eval set: 20 coaching prompts with expected behaviors (safety, uses user data, specific, valid plan JSON); scored by script
- [ ] Memory summarization: compress old notes into a profile
- [ ] Usage dashboard from `coach_usage`: cost per user per day, p50/p95 latency
- [ ] Changes driven by the feedback from M2

### M4 — Polish and show (Week 9, by Dec 7)
- [ ] Progress charts per ladder
- [ ] 5+ users; usage numbers for the demo
- [ ] Demo script + portfolio reflection

## Stretch
- Form-check from a phone video
- Coach shared across a gym: one coach, many athletes

# Plan — Coach App (Artifact 5 moonshot)

**Goal:** an app real people use to progress in calisthenics and MMA conditioning, with meal plans and an AI coach that learns each user over time.

**Users:** Bryan first, then 5+ friends and gym partners by show and tell.

## Milestones

### M1 — Scaffold + v0 live (Week 7, Nov 15) ✅
- [x] Repo, CLAUDE.md, PLAN.md, LOG.md
- [x] Skill ladders: push, pull, legs, core, conditioning (`lib/progressions.ts`)
- [x] Workout logging with deterministic level-ups
- [x] Calorie/protein targets + meal-prep template
- [x] AI coach chat that sees your levels, recent sessions and saved notes
- [x] Coach "memory": the coach can save short notes about you that feed future replies
- [x] Deployed as a static site on GitHub Pages (bryanhuynh11.github.io/coach)

### M2 — Real accounts and persistence (Week 8, by Nov 22)
- [ ] Pick a backend that works without Vercel: Supabase (auth + Postgres, callable from a static site) is the front-runner
- [ ] Auth (email magic link)
- [ ] Tables: users, sessions, coach_notes
- [ ] Move the coach call behind a Supabase Edge Function so users don't need their own API key
- [ ] Migrate localStorage data on first sign-in
- [ ] Onboard 3 real users; collect feedback in `docs/feedback.md`

### M3 — A coach that actually learns (Week 9, by Nov 29)
- [ ] Weekly program generation from the user's levels and schedule
- [ ] Memory summarization: compress old notes into a profile
- [ ] Eval set: 20 coaching prompts with expected behaviors (safety, uses user data, specific); scored by script
- [ ] Cost/latency logging per coach call

### M4 — Polish and show (Week 10, by Dec 7)
- [ ] MMA rounds timer (work/rest intervals)
- [ ] Progress charts per ladder
- [ ] 5+ users; usage numbers for the demo
- [ ] Demo script + portfolio reflection

## Stretch
- Form-check from a phone video
- Coach shared across a gym: one coach, many athletes

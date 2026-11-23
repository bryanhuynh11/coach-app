# Coach

Calisthenics & MMA conditioning progression, meal plans, and an AI coach that learns you.

**Live:** https://bryanhuynh11.github.io/coach/

- **Train:** five skill ladders (push, pull, legs, core, MMA conditioning). Log your sets; hit the target in two sessions and the next level unlocks.
- **Plan:** pick your training days and the coach builds your week. The app checks its plan and fills in your current level for every exercise.
- **Timer:** round timer with Muay Thai, boxing and MMA presets, a bell and a 10-second warning.
- **Meals:** log your weight; targets follow your 7-day average, and if your trend stalls for 2 weeks the app suggests a 200 kcal change.
- **Coach:** a Claude-powered coach that sees your levels, sessions and weight trend, and saves notes about you.
- **Accounts:** sign in by email link to sync across devices and use the coach without your own API key (Supabase; see `docs/SETUP-SUPABASE.md`).

Built for TCSS 490 (Artifact 5, moonshot). See `docs/PLAN.md` for the roadmap and `LOG.md` for the build log.

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000/coach
npm test        # logic tests
npm run build   # static export to out/
```

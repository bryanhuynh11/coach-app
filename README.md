# Coach

Calisthenics & MMA conditioning progression, meal plans, and an AI coach that learns you.

**Live:** https://bryanhuynh11.github.io/coach/

- **Train:** five skill ladders (push, pull, legs, core, MMA conditioning). Log your sets; hit the target in two sessions and the next level unlocks.
- **Meals:** calorie and protein targets from your bodyweight and goal, a meal split, and a meal-prep routine.
- **Coach:** chat with a Claude-powered coach that sees your levels and recent sessions and saves notes about you to use in future replies. Works offline with a rule-based coach if you don't add an API key.

Built for TCSS 490 (Artifact 5, moonshot). See `docs/PLAN.md` for the roadmap and `LOG.md` for the build log.

## Run locally
```bash
npm install
npm run dev     # http://localhost:3000/coach
npm test        # logic tests
npm run build   # static export to out/
```

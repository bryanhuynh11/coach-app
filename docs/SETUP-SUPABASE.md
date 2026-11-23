# Supabase setup (one time, ~15 minutes)

Accounts, cloud sync and the no-API-key coach need a Supabase project. Until this is done the app still works: data stays in the browser and the coach uses your own key or the offline coach.

## 1. Create the project
1. Sign up at https://supabase.com (free plan) and create a project named `coach-app`. Save the database password somewhere safe.
2. **SQL Editor → New query**: paste all of `supabase/migrations/0001_init.sql` and click **Run**.
3. **Authentication → Sign In / Providers → Email**: leave it on. "Confirm email" on means new users must click a link before signing in; turn it off while testing with friends if you want instant sign-up.
   Supabase's built-in email only sends a few emails per hour. That's fine for you and a couple of friends; set up custom SMTP (Authentication → Emails) before inviting more people.
4. **Authentication → URL Configuration**:
   - Site URL: `https://bryanhuynh11.github.io/coach/`
   - Redirect URLs: add `https://bryanhuynh11.github.io/coach/` and `http://localhost:3000/coach/`

## 2. Deploy the coach function (Terminal)
```bash
brew install supabase/tap/supabase
cd ~/Projects/coach-app
supabase init              # only if supabase/config.toml doesn't exist yet; say No to the prompts
supabase login             # opens the browser
supabase link --project-ref YOUR-PROJECT-REF   # the ref is in the project URL
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...   # type your key here yourself; never commit it
supabase functions deploy coach
```
Optional: `supabase secrets set COACH_DAILY_LIMIT=40` (messages per user per 24 hours).

## 3. Point the app at the project
```bash
cp .env.example .env.local     # then fill in URL + anon key from Project Settings → API
npm install
npm run dev                    # test at http://localhost:3000/coach/ — sign in with your email
npm run deploy:portfolio       # builds and copies into ../bryanhuynh11.github.io/coach
cd ../bryanhuynh11.github.io && git add coach && git commit -m "Coach: accounts" && git push
```

## Checking it works
- Sign in on your laptop, log a set, then sign in on your phone: the set should be there.
- Coach tab says "AI coach on (signed in)".
- **Table Editor → coach_usage** shows one row per coach message with tokens and latency (use this for cost numbers in the final demo).

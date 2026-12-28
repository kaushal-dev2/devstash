# Fix: "/var/.env not found" in the production log

Found in the step 11 review (2026-12-28).

## What happens

Every cold start on Vercel logs `/var/.env not found - if you're not configuring your environment separately, check this.` It's harmless, but it's noise in a log that's kept for only an hour.

## What should happen

Production reads its variables from Vercel and has no `.env`, so nothing should be logged.

## Steps to reproduce

Open the site after 5 or more idle minutes, then look at the deployment's runtime logs in Vercel.

## Where the problem probably is

`backend/config/settings.py` calls `environ.Env.read_env(BASE_DIR.parent / ".env")` unconditionally. On Vercel `BASE_DIR.parent` is `/var`. Call it only when the file exists. Keep the local behaviour: real environment variables still win over `.env`.

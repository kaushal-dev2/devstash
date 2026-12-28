# Fix: long cache for React's hashed files

Found in the step 11 review (2026-12-28).

## What happens

Files under `/static/assets/` (React's JavaScript, CSS and fonts) are served with `Cache-Control: public, max-age=0, must-revalidate`. Vercel's CDN caches them (`X-Vercel-Cache: HIT`), but browsers re-check each one on every visit.

## What should happen

Their names contain a content hash (`index-7BI1w95x.js`), so a new build always gets new names. Browsers can keep them for a year: `Cache-Control: public, max-age=31536000, immutable`. `index.html` keeps `no-cache` (set by `FrontendView`), so new deploys still show up at once.

## Steps to reproduce

```powershell
curl.exe -sI https://devstash-five-pearl.vercel.app/static/assets/<the index-*.js name from the page source>
```

## Where the problem probably is

Vercel sets the default header for files from `collectstatic`. A `headers` rule for `/static/assets/(.*)` in `backend/vercel.json` should override it; check Vercel's docs first. Only `/static/assets/`: admin and DRF files under `/static/` have no hash in their names.

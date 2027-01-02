# E2E sign-in test times out on a slow sign-out

Found in the step 31 review.

## What happens

`frontend/e2e/auth.spec.ts` sometimes fails waiting for "Sign in to DevStash" after Sign out. In the failing run the sign-out request took 2.8 s against Neon, and the requests after it were still waiting when Playwright's default 5 s ran out. The next two runs passed.

## What should happen

A slow database doesn't fail the test.

## Where the problem probably is

The `toBeVisible()` right after clicking "Sign out" uses the default 5 s. `registerFreshUser` already waits 15 s for the same reason; do the same here.

## Also seen: the uploads test near its 30 s limit

Found in step 34. `frontend/e2e/uploads.spec.ts` ran out of Playwright's default 30 s per test once, with single requests taking over 3 s against Neon. The item had been deleted and the list was refetching. The next run passed in 24.9 s, so it has little room locally; in CI, with Postgres next to it, it's fast. Step 35 raised `timeout` in `playwright.config.ts` to 60 s, which covers this case.

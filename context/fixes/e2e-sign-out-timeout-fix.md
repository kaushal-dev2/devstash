# E2E sign-in test times out on a slow sign-out

Found in the step 31 review.

## What happens

`frontend/e2e/auth.spec.ts` sometimes fails waiting for "Sign in to DevStash" after Sign out. In the failing run the sign-out request took 2.8 s against Neon, and the requests after it were still waiting when Playwright's default 5 s ran out. The next two runs passed.

## What should happen

A slow database doesn't fail the test.

## Where the problem probably is

The `toBeVisible()` right after clicking "Sign out" uses the default 5 s. `registerFreshUser` already waits 15 s for the same reason; do the same here.

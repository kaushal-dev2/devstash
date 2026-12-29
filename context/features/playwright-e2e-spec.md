# E2E Tests (Playwright)

Roadmap step 28. Track: fast (from the roadmap).

## Why

Unit tests mock the API, and the browser checks are done by hand. A few Playwright tests run the real React app against the real Django API and database, so a broken join between them (CSRF, cookies, proxy, sign-up, item CRUD) fails a test instead of slipping through.

## Spec sections to read

- `project-overview.md`: Tech Stack (the "E2E tests" row)
- `coding-standards.md`: Testing → End to end (Playwright)

## Requirements

- **Tooling**
  - `@playwright/test` as a frontend dev dependency, with Chromium only (decision 1).
  - `frontend/playwright.config.ts`:
    - tests in `frontend/e2e/`, Chromium, headless
    - one worker, since the tests share the development database and allauth's rate limits
    - no retries; trace and screenshot kept on failure
    - `webServer` starts Django and Vite on their own ports (decision 2)
  - `npm run e2e` runs the tests. `npm run test` (Vitest) stays unit-only and skips `e2e/`.
  - The E2E files are type-checked (`tsconfig.node.json`) and linted like the rest.
- **Own servers** (decision 2)
  - Django runs on port 8010 with `EMAIL_VERIFICATION_REQUIRED=False` set in its environment. Real environment variables win over `.env`, so the dev servers and `.env` are untouched.
  - Vite runs on port 5183, with `DJANGO_URL=http://127.0.0.1:8010`. `vite.config.ts` reads `DJANGO_URL`, defaulting to today's `http://127.0.0.1:8000`.
  - Both use the Neon `development` branch from `.env`, as the coding standards say. Nothing points at production.
- **Test users** (decision 3)
  - Each test signs up a fresh user, `e2e-<random hex>@example.com`, with a random password created in the test and never logged.
  - Playwright's global teardown runs a new command, `python manage.py delete_e2e_users`. It deletes only users whose email matches `e2e-<hex>@example.com` exactly, so a real account can't match, and prints how many it deleted.
  - Covered by pytest:
    - deletes matching users and their items
    - leaves look-alikes alone (`e2e-x@example.org`, `me-e2e-1@example.com`, `E2E-…` with other text)
    - reports the count
- **Tests** (decision 4)
  - `e2e/auth.spec.ts`: register, land on the dashboard, sign out, sign back in, see the dashboard again.
  - `e2e/items.spec.ts`:
    1. Register.
    2. Create a snippet from New Item, with its title, a TypeScript language and content typed into Monaco.
    3. See it in Snippets, then open it in the drawer.
    4. Edit its title and save; see the new title in the drawer and the list.
    5. Delete it and confirm; see Snippets empty.
  - `e2e/helpers.ts`: `registerFreshUser(page)` returns the email and password.
  - The tests use role and label locators, matching the Testing Library style, and Playwright's auto-waiting assertions. No fixed sleeps.
- **Docs**
  - `CLAUDE.md`'s command table gets `npm run e2e`.
  - `coding-standards.md`'s E2E section gets the ports, the `delete_e2e_users` cleanup, and `npx playwright install chromium` for a new machine.

## Out of scope

- Running E2E in CI or against the live site (there's no CI yet)
- Firefox and WebKit, mobile viewports, visual snapshots
- E2E for collections, favorites and search (unit tests and browser checks cover them; more flows can come later)
- Email verification in E2E (pytest covers it)

## Acceptance criteria

- [x] `npm run e2e` starts its own servers on 8010 and 5183, runs both tests in Chromium, passes, and stops the servers.
- [x] The dev servers on 8000 and 5173 can stay running while E2E runs.
- [x] After the run, no `e2e-…@example.com` users remain in the development database.
- [x] `npm run test`, `npm run lint` and `npm run build` still pass, and Vitest doesn't pick up `e2e/`.
- [x] pytest covers `delete_e2e_users` (matches, look-alikes, count).
- [x] A test that's made to fail (checked once by hand, then reverted) leaves a trace and screenshot in `playwright-report/`, which git ignores.

## Slices

1. **Setup:** Playwright installed, config, `DJANGO_URL` in the Vite config, Vitest and tsconfig changes, `delete_e2e_users` with pytest, and a smoke test (the home page reports the API healthy).
2. **Flows:** `auth.spec.ts`, `items.spec.ts`, the helper, docs. Then one full run, and the failing-test check.

### Slice 1 plan: setup

- **Files:**
  - `frontend/package.json`: `@playwright/test` (dev) and an `"e2e": "playwright test"` script.
  - **Browser:** run `npx playwright install chromium` once. It downloads Chromium into the user's Playwright cache, outside the repo.
  - `frontend/playwright.config.ts`:
    - `testDir: 'e2e'`, `workers: 1`, `retries: 0`
    - `use: { baseURL: 'http://localhost:5183', trace: 'retain-on-failure', screenshot: 'only-on-failure' }`
    - Two `webServer` entries:
      - `uv run python manage.py runserver 8010 --noreload`, with `cwd: '../backend'` and `env: { EMAIL_VERIFICATION_REQUIRED: 'False' }`, waiting for `http://127.0.0.1:8010/api/health/`
      - `npm run dev -- --port 5183 --strictPort`, with `env: { DJANGO_URL: 'http://127.0.0.1:8010' }`
      - `reuseExistingServer: false` on both, so a stray server isn't used by mistake
    - `globalTeardown: './e2e/global-teardown.ts'`
  - `frontend/e2e/global-teardown.ts`: runs `uv run python manage.py delete_e2e_users` in `../backend` with `execFileSync`, an argument array and no shell.
  - `frontend/e2e/smoke.spec.ts`: the home page shows the API as healthy.
  - `frontend/vite.config.ts`: `const DJANGO_URL = process.env.DJANGO_URL ?? 'http://127.0.0.1:8000'`, and `test.exclude` adds `'e2e/**'` to Vitest's defaults.
  - `frontend/tsconfig.node.json`: include `playwright.config.ts` and `e2e/**/*.ts`.
  - `backend/accounts/management/commands/delete_e2e_users.py`: matches `^e2e-[0-9a-f]{8,32}@example\.com$` with `email__regex` and deletes inside `transaction.atomic()`. Tests in `backend/accounts/tests/test_delete_e2e_users.py`.
  - `.gitignore` already ignores `playwright-report/` and `playwright/.cache/`. Add `frontend/test-results/`.
- **Risks:**
  - `runserver` on Windows with `--noreload` so Playwright can stop it cleanly. I'll check it really stops; if a process is left behind, I'll stop and report rather than kill anything I didn't start.
  - ESLint may need the Node globals for `e2e/` (I'll check `eslint.config.js` and add a files block only if lint complains).

### Slice 2 plan: flows

- **Files:**
  - `frontend/e2e/helpers.ts`: `registerFreshUser(page)` goes to `/register`, fills Email, Password and Confirm password, submits, waits for the Dashboard heading, and returns the credentials. The password comes from `crypto.randomUUID()`.
  - `frontend/e2e/auth.spec.ts`: the auth flow above. The sign-out control is checked in the user menu first.
  - `frontend/e2e/items.spec.ts`: the item flow above.
    - Monaco takes input by clicking its editor, then `page.keyboard.type()`. The content has no brackets or quotes, so auto-closing doesn't change it (`const answer = 42`).
    - Assertions use the drawer heading, the Snippets list buttons ("Open <title>"), the Save button, and the "Delete item?" dialog's confirm button.
  - **Docs:** `CLAUDE.md` and `coding-standards.md`, as above.
- **Risks:**
  - If optional verification still answers sign-up with a "verify your email" step, I'll stop and report. I won't change the sign-up code to suit the test.
  - Flaky waits around the drawer animation: rely on locator assertions, not timeouts.

## Findings while building

- **Three E2E tests pass** (smoke, sign-up with sign-out and sign-in, snippet create, edit and delete) in about 30 seconds, servers included. Each run deletes its users ("Deleted 2 E2E user(s)."). Ports 8010 and 5183 were free afterwards, so `--noreload` let Playwright stop Django cleanly on Windows.
- **Change to the plan: Vite 8 allows one dev server per cache folder.**
  - Started beside `npm run dev`, E2E's Vite refused with "Found another Vite dev process for this project". The lock lives in `node_modules/.vite/lock`.
  - Rather than `--bypass-lock`, which would let two servers write the same optimized-dependency cache, E2E's Vite gets its own `cacheDir` through `E2E_CACHE_DIR`.
  - With that, E2E ran three times in a row with the dev servers up, and they stayed up.
- **Found a bug, written up in `context/fixes/monaco-lost-keystrokes-fix.md`:** Monaco can lose keystrokes when typing fast.
  - Typing `const answer = 42` into the New Item editor saved `cer = 42`, `c answer = 42`, and once at 50 ms per key, `const answer =42`. It happened while the machine ran four dev servers.
  - The likely cause is the controlled `value` round trip in `MonacoEditor.tsx`.
  - It's not fixed here; it belongs to the editors. The test enters the code with `keyboard.insertText` (one input, like a paste) after waiting for the editor's focus, and checks the editor shows the full line before saving.
- **Opening the drawer hides the page behind it from assistive tech** (Radix modal), so role queries can't see the list while it's open. The test closes the drawer to check the edited title in the list, then reopens it to delete, as a person would.
- **Sign-up with verification off** goes straight to the dashboard, as planned; no sign-up code changed.
- **Tooling details:**
  - Vite's `/// <reference types="vitest/config" />` became an import, because ESLint rejects the reference once the file imports `configDefaults`.
  - The E2E files import `./helpers.ts` with its extension, as `tsconfig.node.json` (`nodenext`) requires.
  - `test-results/` was already git-ignored.
- **The failing-test check came naturally:** the first runs' failures left a screenshot, trace and error context in `test-results/` and an HTML report in `playwright-report/`, which is how the two problems above were found.
- **Install:**
  - `@playwright/test` 1.66.1 was the only new package.
  - `npx playwright install chromium` put Chromium, its headless shell, ffmpeg and winldd into `%LOCALAPPDATA%\ms-playwright`.
  - `npm audit` is unchanged (the 2 known `@tailwindcss/typography` warnings).
- **Tests:** 322 pytest (7 new for `delete_e2e_users`), 375 Vitest, 3 Playwright.
- **Context7** isn't connected in this session. The config follows Playwright 1.66's types (`webServer` array, `globalTeardown`), and Vite's lock behaviour was read from its installed source.

## Depends on

- 21 (done)

## References

- `project-overview.md`: Tech Stack
- `coding-standards.md`: Testing → End to end
- Playwright docs: test configuration, `webServer`, global teardown, locators (checked when building)

## Decisions (approved 2026-12-29)

1. **New dev package: `@playwright/test` 1.66.1** (Apache-2.0), as the project overview names, with only Chromium installed (`npx playwright install chromium` downloads the browser, about 150 MB, into the user's Playwright cache, not the repo). Firefox and WebKit can be added later.
2. **E2E starts its own servers on ports 8010 and 5183,** with email verification off for that Django process only. Your dev servers on 8000 and 5173 keep running, `.env` isn't changed, and the database is still the Neon development branch. This needs one change to `vite.config.ts`: the proxy target reads `DJANGO_URL`, defaulting to today's value.
3. **Test users are deleted after each run** by a new `delete_e2e_users` command that only matches the exact `e2e-<hex>@example.com` pattern, so the development database doesn't fill up with test accounts. The alternative is leaving them and cleaning up by hand.
4. **Two flows for now:** sign-up with sign-out and sign-in, and item create, edit and delete (with Monaco). This is what the roadmap and overview ask for. Collections, favorites and search stay with unit tests and browser checks.
5. **Run on demand** (`npm run e2e`), at the end of a feature as the coding standards say. Not in `npm run test`, and no CI for now.
6. **Two slices:** setup with a smoke test, then the flows.

## Open questions

- None beyond the decisions above.

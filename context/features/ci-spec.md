# CI (GitHub Actions)

Roadmap step 42. Track: fast (from the roadmap).

## Why

Today the checks run only when I remember to run them on my machine. A GitHub Actions workflow runs them on every push and pull request, so a broken commit shows a red cross on GitHub, and reviewers can see the project's tests pass.

## Spec sections to read

- `coding-standards.md`: "Checks before every commit" and Testing → End to end
- `CLAUDE.md`: Commands and Safety rules

## Requirements

- **One workflow, `.github/workflows/ci.yml`:**
  - Runs on every push to any branch, and on pull requests into `main`.
  - `permissions: contents: read`, the least it needs.
  - A new push to the same branch cancels the older run (`concurrency`).
  - Runs on `ubuntu-latest`.
- **Job `backend`** (in `backend/`):
  - **Setup:** Python 3.12 and uv through `astral-sh/setup-uv`, with its cache; then `uv sync --locked`.
  - **Database:** a Postgres 18 service container (the Neon development branch runs 18).
  - **Environment** (fake values written in the workflow, no GitHub secrets):
    - `DJANGO_SECRET_KEY=ci-only-not-a-secret`
    - `DJANGO_DEBUG=True`, as locally. With DEBUG off when settings load, the HTTPS settings would redirect every test request.
    - `DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1`
    - `DATABASE_URL` pointing at the service container
  - **Steps**, the same checks as "Checks before every commit":
    - `uv run ruff check .`
    - `uv run ruff format --check .`
    - `uv run python manage.py makemigrations --check --dry-run`
    - `uv run pytest`
- **Job `frontend`** (in `frontend/`):
  - Node 26 with the npm cache keyed on `frontend/package-lock.json`, then `npm ci`.
  - Then `npm run lint`, `npm run test` and `npm run build`.
- **Job `e2e`** (decision 3):
  - Runs after `backend` and `frontend` both pass.
  - Uses its own Postgres 18 service, `uv sync --locked`, `npm ci`, and `npx playwright install --with-deps chromium`.
  - Runs `uv run python manage.py migrate`, since the CI database starts empty and the system item types come from a data migration.
  - Then runs `npm run e2e`. The Playwright config already starts Django on 8010 and Vite on 5183, and deletes its users afterwards.
  - On failure, uploads `frontend/playwright-report/` and `frontend/test-results/` as an artifact, kept for 7 days.
- **Actions pinned to major versions** (`actions/checkout@v5` and so on; decision 4).
- **Docs:**
  - `coding-standards.md`: a short "CI" section saying what runs where, and that CI uses its own Postgres with fake values and never Neon.
  - `CLAUDE.md`: one line under Commands pointing at the workflow.
  - The status badge goes in the README at step 40. This step records the badge URL in the spec findings.

## Out of scope

- Blocking merges or Vercel deploys on CI. Vercel still deploys on push as today, and branch protection can come later.
- Deploying from CI, coverage reports, Dependabot, caching Playwright's browsers
- Running against Neon or production

## Acceptance criteria

- [x] Pushing the feature branch runs `backend`, `frontend` and `e2e`, and all three pass on GitHub.
- [x] The workflow holds no real secrets and doesn't read any GitHub secrets.
- [x] A deliberately failing check makes the run fail, checked once on the branch and then reverted.
- [x] A failing E2E run uploads the Playwright report as an artifact (seen in the same check).
- [x] Local checks are unchanged: pytest, Vitest, lint, build and `npm run e2e` still pass.

## Slices

1. **Unit checks:** the workflow with the `backend` and `frontend` jobs. Push the feature branch and see both pass.
2. **E2E and docs:** the `e2e` job and the docs. Push, see all three jobs pass, then run the failing-check test and revert it.

### Slice 1 plan: unit checks

- **Files:** `.github/workflows/ci.yml` with the triggers, permissions, concurrency, and the `backend` and `frontend` jobs above.
  - The Postgres service has a health check (`pg_isready`), so pytest starts only once the database is ready.
  - `working-directory` set per job.
- **Check:** push `feature/ci` (decision 5) and read the run with `gh run watch` or `gh run view`.
  - If a test that passes locally fails in CI, I'll stop and report it rather than change the test to suit CI.
  - The likely suspects are environment differences: line endings, time zones, file paths, or `.env` values CI doesn't have.
- **Risks:**
  - pytest locally reads `EMAIL_VERIFICATION_REQUIRED` and the GitHub keys from `.env`, which CI doesn't have; CI uses the defaults. A test relying on a local `.env` value would show up here.
  - Windows-only assumptions in tests, such as path separators.

### Slice 2 plan: E2E and docs

- **Files:**
  - `ci.yml` gets the `e2e` job above. `needs: [backend, frontend]` saves minutes when unit checks already fail.
  - The docs as above.
- **Check:**
  1. Push and see all three jobs pass.
  2. Commit a temporary failing assertion in `e2e/smoke.spec.ts` and push it: the run should fail, with the report artifact.
  3. Revert it with a new commit and push: green again.

  The temporary commit and its revert stay in the branch history, which is fine on a feature branch.
- **Risks:**
  - On Linux, `uv` and `npm` must be on the path for Playwright's `webServer` and the teardown's `execFileSync('uv')`. Setup puts them there.
  - The first `npx playwright install --with-deps` takes a minute or two. That's acceptable; caching is out of scope.

## Findings while building

- **Run times on GitHub:**
  - About 35 seconds each for `backend` and `frontend`, then about 75 seconds for `e2e`.
  - pytest ran all 322 tests in 4.9 seconds against the local Postgres container. The same suite takes about 7½ minutes locally, where every query crosses the network to Neon.
- **`astral-sh/setup-uv` has no `v10` tag,** only exact versions, so the first run failed at "Unable to resolve action". It's pinned to `v10.4.2`; the others use major tags (`@v7`), as decided.
- **No `.env` difference showed up:** every backend test passed in CI with only the fake values, so no test depends on a local `.env` value.
- **The E2E item test failed once in CI, from a known bug:**
  - CI's machine is faster, so the test clicked the item's card while the drawer was still sliding out after Escape, and the drawer never reopened.
  - The wait for "the dialog named after the item is gone" passed too early, because the closing drawer loses its title (`context/fixes/drawer-close-skeleton-fix.md`, now updated with this).
  - The test now waits until no dialog is left. A person clicking during the slide-out may hit the same lost click, so the drawer fix should cover it.
- **Locally, sign-up once took over 5 seconds** against Neon (real password hashing plus several round trips), so the sign-up helper now waits up to 15 seconds for the dashboard.
- **Failing-check test:**
  - A temporary commit expected the wrong status text in `e2e/smoke.spec.ts`.
  - The run failed in `e2e`, and the `playwright-report` artifact was kept (about 900 KB).
  - Reverting it turned the run green again. Both commits stay in the branch history on purpose.
- **Status badge for the README (step 40):** `[![CI](https://github.com/kaushal-dev2/devstash/actions/workflows/ci.yml/badge.svg)](https://github.com/kaushal-dev2/devstash/actions/workflows/ci.yml)`
- **No real secrets:** the workflow holds only fake values and reads no GitHub secrets. `permissions: contents: read`.
- **Context7** isn't connected in this session. Action versions and inputs were read from GitHub's API (releases, tags and setup-uv's README) instead of from memory.

## Depends on

- 28 (done)

## References

- GitHub Actions docs: workflow syntax, service containers, `concurrency`, `permissions`, artifacts (checked when building)
- `astral-sh/setup-uv`, `actions/setup-node`, Playwright's CI guide

## Decisions (approved 2026-12-29)

1. **GitHub Actions with three jobs** (backend, frontend, E2E), running the same checks as "Checks before every commit". The repo is public, so Actions minutes are free.
2. **CI uses a throwaway Postgres 18 container with fake values written in the workflow,** never Neon. No GitHub secrets are needed, nothing in CI can touch your data, and the safety rules stay intact.
3. **E2E runs in CI too,** after the unit checks pass. It adds a few minutes per push, but it's what proves the "unit and E2E green" gate on every change, and the Playwright config already starts its own servers. The alternative is keeping E2E local-only.
4. **Actions pinned to major version tags** (`@v5`), the common choice that picks up fixes. Pinning to commit SHAs is stricter against a hijacked action, but needs manual updates; it can come with Dependabot later.
5. **Pushing the feature branch is part of building this step,** since CI can only be checked on GitHub. Approving the spec approves pushing `feature/ci` (not `main`) as often as the slices need. Merging and pushing `main` still wait for your yes.
6. **CI reports; it doesn't block.** Vercel keeps deploying on push, and there's no branch protection yet. Both can come later.
7. **Two slices:** unit checks, then E2E and docs.

## Open questions

- None beyond the decisions above.

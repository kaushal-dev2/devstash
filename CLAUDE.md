# DevStash (Django + React)

One searchable hub for a developer's snippets, prompts, commands, notes, files, images and links. Django + DRF backend, React + Vite frontend, hosted on Vercel. A learning and portfolio project.

## Context files (loaded every session)

- @context/coding-standards.md
- @context/roadmap.md
- @context/current-feature.md

## Read only when needed

- `context/project-overview.md` is the full spec (about 40 KB). Read only the sections the current feature spec lists under "Spec sections to read". Don't read the whole file unless I ask.
- `context/features/<name>-spec.md` is the current feature's spec, linked from `current-feature.md`.
- `context/history.md` lists finished features. Read it only when I ask.
- `context/screenshots/` holds UI references. Open the ones a spec names.

## Commands

Run backend commands in `backend/` and frontend commands in `frontend/` (frontend from roadmap step 3). The backend uses uv: `uv run` runs a command inside the project's virtual environment, so there's no need to activate it.

| Task | Backend | Frontend |
| --- | --- | --- |
| Install dependencies | `uv sync` | `npm install` |
| Add a package (ask me first) | `uv add <pkg>`, or `uv add --dev <pkg>` for dev tools | `npm install <pkg>` |
| Dev server | `uv run python manage.py runserver` (port 8000) | `npm run dev` (port 5173) |
| Tests | `uv run pytest` | `npm run test` |
| End-to-end tests (end of a feature) | — | `npm run e2e` (starts its own servers) |
| Lint and format | `uv run ruff check .` and `uv run ruff format --check .` | `npm run lint` |
| Build and type-check | — | `npm run build` |
| Migrations | `uv run python manage.py makemigrations <app> --name <change>`, then `uv run python manage.py migrate` | — |

The full list of checks to pass before committing is under "Checks before every commit" in `coding-standards.md`. GitHub Actions (`.github/workflows/ci.yml`) runs the same checks, plus the E2E tests, on every push.

## Workflow

Every feature goes through the `/feature` skill:

Each roadmap step runs on one of two tracks (see "Track" in `roadmap.md` and the table in `.claude/skills/feature/SKILL.md`):

- **Fast track (default):** I approve the spec, which includes a plan for every slice. Claude builds the slices one after another, committing each on the feature branch once its checks pass, then runs one browser check and the review, fixes nits, and stops once to ask "Commit and merge?". Then "Push main?".
- **Gated track (file storage and payments: steps 30, 31, 35, 37):**
  1. **Load:** `/feature load <spec-name>` fills `current-feature.md` from the spec.
  2. **Start:** `/feature start` creates `feature/<name>`, plans the first slice and stops for my approval.
  3. **Build:** after I approve the plan, build that slice only, run the checks, tick it, propose a commit message and stop.
  4. **Next:** I reply "commit", "next" or what to change.
  5. **Review and explain:** `/feature review`, then `/feature explain`.
  6. **Complete:** `/feature complete` asks before the final commit and merge, and again before pushing.

Research steps use `/research <prompt-name>` and only write documentation.

## Control rules

- Never write code in Plan mode, or before I approve the spec (fast track) or the slice plan (gated track).
- Gated track: build one slice at a time and stop after each one. Fast track: build the approved slices in order, and stop at once for a failing check after 2–3 attempts, a new package, an open question, a change to the plan, a security or data-loss risk, or anything that touches production.
- Never commit, merge, push or delete files without asking me first. The one exception: on the fast track, approving the spec approves one commit per passing slice on the feature branch.
- Don't add features that aren't in the spec, and don't refactor unrelated code.
- If you find an unrelated bug, write it up in `context/fixes/` and carry on. Don't fix it now.
- After 2–3 failed attempts at the same problem, stop and explain what is blocking.
- If a spec is unclear or missing something, ask. Don't guess.
- Briefly explain non-obvious decisions. I need to understand every file.

## Safety rules

- Local work uses the Neon `development` branch only. Never connect to or run anything against `production` unless I say so in the current session.
- Never read, print or log values from `.env`. If you need a value, ask me.
- Payments stay in mock or Razorpay test mode. Never add or use `rzp_live_` keys.
- No secrets in code, commits, docs or test fixtures. `.env.example` holds fake values only.

## Git

- Branch from `main`: `feature/<name>`, `fix/<name>` or `research/<name>`.
- Use conventional commit messages: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.
- One feature per branch. A commit per approved slice is fine.
- Never credit Claude in commit messages or PR descriptions: no `Co-Authored-By: Claude` line and no "Generated with Claude" text.

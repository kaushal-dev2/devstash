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

These work after roadmap steps 2 and 3. Run backend commands in `backend/` with its virtual environment active, and frontend commands in `frontend/`.

| Task | Backend | Frontend |
| --- | --- | --- |
| Dev server | `python manage.py runserver` (port 8000) | `npm run dev` (port 5173) |
| Tests | `pytest` | `npm run test` |
| Lint and format | `ruff check .` and `ruff format --check .` | `npm run lint` |
| Build and type-check | — | `npm run build` |
| Migrations | `python manage.py makemigrations <app> --name <change>`, then `python manage.py migrate` | — |

The full list of checks to pass before committing is under "Checks before every commit" in `coding-standards.md`.

## Workflow

Every feature goes through the `/feature` skill:

1. **Load:** `/feature load <spec-name>` fills `current-feature.md` from the spec.
2. **Start:** `/feature start` creates `feature/<name>`, plans the first slice and stops for my approval.
3. **Build:** after I approve the plan, build that slice only, run the checks, tick it, propose a commit message and stop.
4. **Next:** I reply "commit", "next" or what to change.
5. **Review and explain:** `/feature review`, then `/feature explain`.
6. **Complete:** `/feature complete` asks before the final commit and merge, and again before pushing.

Research steps use `/research <prompt-name>` and only write documentation.

## Control rules

- Never write code in Plan mode, or before I approve the slice plan.
- Build one slice at a time and stop after each one.
- Never commit, merge, push or delete files without asking me first.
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

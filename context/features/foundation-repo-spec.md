# Repo and tooling

Roadmap step 1.

## Why

Before any code exists, the project needs version control and the control loop: Claude builds one approved slice at a time and stops, and I decide every commit.

## Spec sections to read

- `project-overview.md`: Development Environment, Project Structure, Critical Development Rules

## Requirements

- Git repository at the project root, branch `main`.
- `.gitignore` for Python, Node, Vite, Playwright, Vercel and env files; `.env.example` stays tracked.
- `.env.example` with the variables step 2 needs, all with fake values.
- `CLAUDE.md`:
  - Auto-loads only `coding-standards.md`, `roadmap.md` and `current-feature.md`.
  - Tells Claude to read only the `project-overview.md` sections a feature spec names.
  - Holds the workflow, control rules and safety rules (these replace DevStash's separate `ai-interaction.md`, so there is one less auto-loaded file).
- `context/current-feature.md`, using the playbook template.
- `context/history.md`, for finished features (not auto-loaded).
- `context/fixes/` and `context/research/`, each with a short README saying what goes there.
- A gated `/feature` skill in `.claude/skills/feature/` with `load`, `start`, `test`, `review`, `explain` and `complete` actions.
- A `/research` skill that writes documentation only, to `docs/`.
- `.claude/settings.json` that stops Claude reading `.env` files.

**For me to do (Claude can't create accounts or install software):**
- Install the newest Python 3.12 from python.org (3.12.0 is installed now), and update the global npm.
- Create a Neon project with `development` and `production` branches. Copy the development connection string into my own `.env`.

## Out of scope

- Anything inside `backend/` and `frontend/`. Steps 2 and 3 create these folders with Django's and Vite's generators, which expect them to be empty or missing.
- A GitHub remote, the project README (step 40) and a license.
- Environment variables for later steps. Each step adds its own to `.env.example`.

## Acceptance criteria

- [ ] `git status` works at the project root, on branch `main`.
- [ ] `git check-ignore .env` reports `.env` as ignored; `.env.example` is not ignored.
- [ ] `CLAUDE.md` auto-loads exactly three files and no others.
- [ ] `/feature` with no action lists the six actions.
- [ ] `start` stops after one slice; `complete` asks before committing and again before pushing.
- [ ] No auto-loaded file mentions Next.js, Prisma, Stripe or OpenAI.
- [ ] `py -3.12 --version` shows the newest 3.12 release, and `node --version` shows an LTS release (me).
- [ ] Neon has `development` and `production` branches, and `.env` holds the development connection string (me).

## Slices

1. All files above, plus `git init`. One slice: it's setup only, with no app code.

## Depends on

- None

## References

- Project playbook (Claude Docs): templates section
- Course feature skill: `04. coding-with-ai-course-resources/.../skills/feature/`

## Open questions

- None

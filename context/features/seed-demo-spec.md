# Demo seed command

Roadmap step 8.

## Why

Step 9 replaces the dashboard's mock data with the real API, and it needs real rows to show. Every later step needs them too, for checking lists, search and the drawer by hand. `seed_demo` fills the Neon `development` database with one demo user and DevStash's demo content in a single command, and can be rerun at any time to reset that user's data.

## Spec sections to read

- `project-overview.md`: Data Model → Seed data (two lines). Nothing else; the models are done (step 7).

## Requirements

- **A management command** `stash/management/commands/seed_demo.py`, run as `uv run python manage.py seed_demo`.
- **The demo content** lives in `stash/demo_data.py` as plain Python data, ported from DevStash's `prisma/seed.ts`, with the MIT notice at the top (`# Adapted from DevStash by Brad Traversy, MIT License.`). The command reads it; nothing else does.
- **The demo user:** `demo@example.com` (a domain reserved for examples, so it's never a real address), first name "Demo", last name "User", not staff, not Pro.
  - **No password in code.** Without options the user gets an unusable password, so nobody can sign in as them. `--password <value>` sets one, for signing in once auth exists (step 12).
- **5 collections**, all owned by the demo user:

  | Collection | Description | Default type | Favourite |
  | --- | --- | --- | --- |
  | React Patterns | Reusable React patterns and hooks | snippet | yes |
  | AI Workflows | AI prompts and workflow automations | prompt | yes |
  | DevOps | Infrastructure and deployment resources | — | no |
  | Terminal Commands | Handy shell, git and npm commands | command | no |
  | Design Resources | UI libraries, docs and icons | link | no |

  DevStash's seed creates only the first 3, but groups its items under all 5 names in its comments. The last 2 descriptions are new.
- **18 items** with DevStash's titles, content, descriptions, languages and URLs, unchanged:

  | Collection | Items (type) | Pinned | Favourite |
  | --- | --- | --- | --- |
  | React Patterns | useDebounce Hook, useLocalStorage Hook, Compound Component Pattern (snippet, `typescript`) | useDebounce Hook | — |
  | AI Workflows | Code Review Assistant, Documentation Generator, Refactoring Assistant (prompt) | — | Code Review Assistant |
  | DevOps | Docker Compose - Node.js + PostgreSQL (snippet, `yaml`), Deploy to Production (command), Docker Documentation and GitHub Actions Documentation (link) | — | — |
  | Terminal Commands | Git Undo Last Commit (Keep Changes), Docker Cleanup, Kill Process on Port, Check Outdated Packages (command) | Git Undo Last Commit | — |
  | Design Resources | Tailwind CSS Documentation, shadcn/ui Components, Radix UI Primitives, Lucide Icons (link) | — | Tailwind CSS Documentation |

  - Text types use `content_type` `TEXT`; links use `URL`, with the URL in `url` and `content` empty.
  - Each item is in exactly one collection.
- **Tags** (DevStash's seed has none; see Decisions). 17 tags, 1 or 2 per item, all owned by the demo user:

  | Item | Tags |
  | --- | --- |
  | useDebounce Hook, useLocalStorage Hook | react, hooks |
  | Compound Component Pattern | react, patterns |
  | Code Review Assistant | ai, code-review |
  | Documentation Generator | ai, docs |
  | Refactoring Assistant | ai, refactoring |
  | Docker Compose - Node.js + PostgreSQL | docker, postgres |
  | Deploy to Production | deploy, git |
  | Docker Documentation | docker, docs |
  | GitHub Actions Documentation | ci, docs |
  | Git Undo Last Commit (Keep Changes) | git |
  | Docker Cleanup | docker |
  | Kill Process on Port | shell |
  | Check Outdated Packages | npm |
  | Tailwind CSS Documentation | css, docs |
  | shadcn/ui Components, Radix UI Primitives | ui, react |
  | Lucide Icons | icons |

- **Safe to rerun:** each run deletes the demo user's items, collections, tags and custom types, then creates them again. It never touches another user's data or the system types. The whole run is one `transaction.atomic()`, so a failure leaves the old data in place.
- **Validated:** every object goes through `full_clean()` before it's saved, so bad demo data fails loudly instead of being stored.
- **Not for production:** when `DEBUG` is `False`, the command stops with a `CommandError` unless `--allow-production` is passed.
- **Output:** one summary line, e.g. `Seeded demo@example.com: 5 collections, 18 items, 17 tags.` If the system types are missing (migrations not run), it stops with a `CommandError` that says to run `migrate`.
- **Tests** in `stash/tests/test_seed_demo.py`, calling the command with `call_command`.
- Run on the Neon `development` branch only.

## Out of scope

- Signing in as the demo user and verifying its email (allauth, steps 12 and 13).
- Running the command on production. Whether the live site gets a demo user is decided in step 11 or 41.
- Staggered or back-dated timestamps: all rows get the time of the run, so "recent" order is creation order.
- File and image items: DevStash's seed has none, and uploads come in step 30.
- The dashboard API and replacing the mock data (step 9).

## Acceptance criteria

- [x] `uv run python manage.py seed_demo` on the development branch prints the summary line, and the admin shows the demo user's 5 collections, 18 items and 17 tags, with the links, pins and favourites in the tables above.
- [x] Running it a second time leaves exactly the same counts, with no duplicates.
- [x] `uv run pytest` passes, with tests for:
  - the counts, each collection's items, pins, favourites and default types
  - every item's type, content type, and URL or content
  - the tags of 2 or 3 sample items
  - a rerun giving the same result, and another user's data and the system types left alone
  - an unusable password by default, and `--password` setting one
  - the `CommandError` when `DEBUG` is `False`, and `--allow-production` overriding it
  - the `CommandError` when the system types are missing
- [x] `ruff check`, `ruff format --check` and `makemigrations --check --dry-run` pass.

## Slices

1. **Command, user and collections:**
   - the command with its options, the production guard, the missing-types check and the summary line
   - the demo user and the 5 collections, rerun-safe, in one transaction
   - tests for these
2. **Items, tags and links:**
   - port the 18 items into `demo_data.py`, add the tags, link each item to its collection
   - tests for items, tags and links
   - run the command on the development branch, twice, and check the admin

## Depends on

- 7 (done).

## References

- DevStash: `prisma/seed.ts` (demo user, 3 collections, 18 items, links)
- `project-overview.md`: Data Model → Seed data
- Django docs: "How to create custom django-admin commands" (`BaseCommand`, `CommandError`, `add_arguments`)

## Decisions (approved 2026-12-28)

1. **5 collections**, adding "Terminal Commands" and "Design Resources", the names DevStash's seed comments use.
2. **All 18 items.** Change "17" to "18" in `project-overview.md` and `roadmap.md` when this step completes.
3. **No password in code:** an unusable password by default, `--password` to set one.
4. **The demo email is `demo@example.com`.**
5. **The 17 tags above are added**, so item cards show tags once step 9 uses real data.
6. **Production guard:** refuse when `DEBUG` is `False` unless `--allow-production` is passed.

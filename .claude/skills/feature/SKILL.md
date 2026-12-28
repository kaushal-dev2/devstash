---
name: feature
description: Feature workflow for the current roadmap feature - load, start, test, review, explain or complete. Fast track by default; gated track for file storage and payments.
argument-hint: load <spec-or-number>|start|test|review|explain|complete
disable-model-invocation: true
---

# Feature workflow

Takes one roadmap feature from spec to merge.

## Tracks

The roadmap names the track (see "Track" in `roadmap.md`); the spec repeats it.

| | Fast track (default) | Gated track (steps 30, 31, 35, 37) |
| --- | --- | --- |
| Approval to build | The spec, including a plan for every slice | The spec, then each slice's plan |
| Slices | Built one after another without stopping; each is committed on the feature branch once its checks pass | One at a time; stop after each with a proposed commit |
| Browser check | Once, after the last slice | After each slice that changes the UI |
| Review and complete | One stop: the review verdict, nits already fixed, and the completion ready | Separate review, then complete |
| Stops | 1. spec, 2. "Commit and merge?", 3. "Push main?" | Every step |

**The fast track still stops at once** for: a failing check after 2–3 attempts, a new package, a question the spec doesn't answer, a change to the approved plan, anything outside the spec, a security or data-loss risk, and anything that touches production. A review finding that is a bug (not a nit) also stops it.

## Working file

`context/current-feature.md`, already loaded through `CLAUDE.md`. Its sections:

- `# Current Feature: <name>`
- `## Status`: Not Started | Planning | In Progress | In Review | Complete
- `## Spec`: link to the feature or fix spec
- `## Goals`
- `## Slices`: checkboxes
- `## Notes`: decisions made during the build
- `## Last step`: what Claude did last and what it is waiting for

## Task

Run the requested action: $ARGUMENTS

| Action | What it does | Stops for |
| --- | --- | --- |
| `load <spec or roadmap number>` | Fill `current-feature.md` from a spec, drafting the spec first if it doesn't exist | Me to check the spec, goals and slices |
| `start` | Create the branch. Fast: build every slice, then review. Gated: plan the next slice and build it after approval | Fast: only on problems, then "Commit and merge?". Gated: plan approval, then the end of the slice |
| `test` | Add missing tests for this feature and run them | Me to review the tests |
| `review` | Check goals, acceptance criteria, quality and scope | My decision |
| `explain` | Explain every changed file and how they connect | — |
| `complete` | Update history and roadmap, final commit, merge | "yes" to commit and merge, then "push" to push |

The steps for each action are in [actions/](actions/).

With no action, list the actions above and show the current feature's name, status and next unchecked slice.

## Rules for every action

- Never commit, merge, push or delete files without my approval in this conversation. On the fast track, approving the spec approves one commit per passing slice on the feature branch, and nothing else: merging, pushing and deleting still need their own yes.
- Read only the `project-overview.md` sections the feature spec lists.
- If the spec is unclear or missing something, ask instead of guessing.
- Keep `current-feature.md` short: no history in it.

## Dont add claude name in commit message
 - Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> dont add this 
---
name: feature
description: Gated feature workflow for the current roadmap feature - load, start, test, review, explain or complete. Every action stops for my approval.
argument-hint: load <spec-or-number>|start|test|review|explain|complete
disable-model-invocation: true
---

# Feature workflow

Takes one roadmap feature from spec to merge, one approved slice at a time.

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
| `start` | Create the branch and plan the next slice; build it after approval | Plan approval, then the end of the slice |
| `test` | Add missing tests for this feature and run them | Me to review the tests |
| `review` | Check goals, acceptance criteria, quality and scope | My decision |
| `explain` | Explain every changed file and how they connect | — |
| `complete` | Update history and roadmap, final commit, merge | "yes" to commit and merge, then "push" to push |

The steps for each action are in [actions/](actions/).

With no action, list the actions above and show the current feature's name, status and next unchecked slice.

## Rules for every action

- Never commit, merge, push or delete files without my approval in this conversation.
- Read only the `project-overview.md` sections the feature spec lists.
- If the spec is unclear or missing something, ask instead of guessing.
- Keep `current-feature.md` short: no history in it.

## Dont add claude name in commit message
 - Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com> dont add this 
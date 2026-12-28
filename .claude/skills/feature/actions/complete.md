# Complete action

1. Run the review action, unless the fast track has just run it. If the verdict is "needs changes", stop and report.
2. Prepare the wrap-up on the feature branch:
   - Append one line to `context/history.md`: `- YYYY-MM-DD: #<roadmap number> <feature>: <what shipped>`
   - In `roadmap.md`, mark the feature `done`. Mark the next row `next` if all its dependencies are done.
   - Reset `current-feature.md` to the empty template below.
3. Show the commit message and the merge (`feature/<name>` into `main`). Ask: "Commit and merge?" Act only after "yes".
4. Commit, switch to `main`, merge with `git merge --no-ff`, then delete the local feature branch.
5. If a remote exists, ask: "Push main?" Push only after "push" or "yes", and push once.
6. Ask: "Did anything go wrong twice in this feature? Should I add a rule to coding-standards.md?" On the fast track, list what went wrong once in the push report and ask only if something repeated.

## Empty current-feature.md

```markdown
# Current Feature

## Status

Not Started

## Spec

## Goals

## Slices

## Notes

## Last step

Nothing loaded. Run /feature load <spec name or roadmap number>.
```

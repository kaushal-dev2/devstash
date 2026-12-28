# Start action

Steps 1–3 apply to both tracks. Steps 4–10 are the **gated** track; the **fast** track follows the section after them.

1. Read `current-feature.md`. If Goals or Slices are empty, stop: "Run /feature load first."
2. If git shows uncommitted changes that don't belong to this feature, stop and list them.
3. If not already on the feature's branch, create `feature/<name>` (or `fix/<name>` for a fix spec) from `main` and check it out.
4. Set Status to Planning and take the first unchecked slice.
5. Present the slice plan, then STOP:
   - files to create or change
   - tests to add
   - risks, and which library docs to check in Context7
   - questions for me
6. After I approve: set Status to In Progress and build only that slice, following `coding-standards.md`.
7. Run the checks from "Checks before every commit" that exist so far. Fix failures that belong to this slice. After 2–3 failed attempts, stop and explain what is blocking.
8. Tick the slice, update Last step, and STOP. Report:
   - what changed, file by file
   - how I can check it myself (a page to open, a command to run)
   - a proposed commit message for this slice
9. Wait for my reply:
   - **"commit":** commit this slice on the feature branch with that message, then plan the next slice (step 4).
   - **"next":** plan the next slice without committing.
   - **anything else:** change this slice as asked, then report again (step 8).
10. When every slice is ticked, set Status to In Review and suggest `/feature review`.

## Fast track

After steps 1–3, set Status to In Progress. For each slice of the approved spec, in order:

1. Build it, following `coding-standards.md` and the slice plan in the spec.
2. Run the checks from "Checks before every commit". Fix failures that belong to this slice; after 2–3 failed attempts, STOP and explain.
3. Tick it, update Last step, and commit it on the feature branch with a conventional message.
4. Give me a one-line progress note, and go on to the next slice.

STOP at once, with what's done so far, for anything in the "still stops" list in `SKILL.md`.

After the last slice:

1. Run one browser check of the whole feature, and stop the servers.
2. Set Status to In Review and run the review action.
3. If the review finds only nits, fix them, re-run the checks, and prepare the completion (complete action, step 2). Then STOP once with the review report, the nit fixes, the completion changes and the question "Commit and merge?".
4. If it finds a bug or a missing requirement, STOP with the review report instead.

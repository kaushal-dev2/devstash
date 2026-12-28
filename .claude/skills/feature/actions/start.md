# Start action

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

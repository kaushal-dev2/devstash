# Review action

1. Read `current-feature.md` and the feature spec.
2. Review every change against `main`: `git diff main`, plus untracked files.
3. Run the checks from "Checks before every commit" in `coding-standards.md`.
4. Report:
   - ✅ each goal and acceptance criterion that is met
   - ❌ each one that is missing or incomplete
   - ⚠️ bugs and quality issues: ownership checks, validation, N+1 queries, error handling, broken `coding-standards.md` rules
   - 🚫 scope creep: code the spec didn't ask for
   - each check that was run, and its result
5. Give a verdict, "ready to complete" or "needs changes", with the list. **Gated track:** STOP and fix nothing unless I ask. **Fast track:** fix the nits and carry on (start action, "After the last slice"); stop for anything that isn't a nit.

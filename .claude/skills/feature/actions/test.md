# Test action

1. Read `current-feature.md`. List the files this feature changed: `git diff main --name-only`, plus untracked files from `git status`.
2. Find code with logic but no tests: views, serializers, services, providers, hooks, helpers and key components.
3. Write the missing tests following "Testing" in `coding-standards.md`. Every endpoint gets the four standard tests: the owner can use it, a signed-out request is refused, another user gets 404, and bad input gets 400.
4. Don't write tests just to raise the count. Skip trivial code.
5. Run `pytest` in `backend/` and `npm run test` in `frontend/`, for whichever side this feature touched.
6. Report the tests added, the results, and anything left untested and why. STOP.

# Explain action

1. Read `current-feature.md`.
2. List the changed files: `git diff main --name-only`, plus untracked files from `git status`.
3. For each file, give:
   - its path, and whether it is new or changed
   - what it does, in one or two sentences
   - its key functions, classes or patterns
   - anything I need to know to maintain it on my own
4. End with how the pieces connect, for example: request → URL → view → serializer or service → model → response → TanStack Query hook → component.
5. Add one or two questions an interviewer might ask about this feature, with short answers.

## Output format

```
## Files changed

**backend/stash/views.py** (changed)
What changed and why.

## How it connects

...

## Interview questions

...
```

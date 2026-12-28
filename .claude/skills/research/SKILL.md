---
name: research
description: Run a research prompt from context/research/ and write the findings to docs/. Documentation only, no code changes.
argument-hint: <prompt-name>
disable-model-invocation: true
---

# Research

Run the research prompt: $ARGUMENTS

1. With no argument, stop with "Usage: /research <prompt-name>" and list the files in `context/research/`.
2. Read `context/research/<prompt-name>.md`. If it doesn't exist, stop and list the available prompts.
3. Answer every question in the prompt from the sources it names: official docs first, Context7 for library docs, and web search for plans, prices and limits. Read project files when a question is about this codebase.
4. Write the result to the prompt's Output path (by default `docs/<topic>-plan.md`). Include:
   - a short answer to each question
   - the recommended approach, as steps
   - limits, costs and risks
   - anything still unknown, marked **To test**
   - a Sources list with links and the date each was checked
5. Summarize the findings and the recommendation, then STOP.

## Rules

- Documentation only: don't change source code, settings or dependencies.
- No branches or commits. I decide those.
- Never sign up for, or change, any external account.
- Prefer official docs, and label community sources as community sources.

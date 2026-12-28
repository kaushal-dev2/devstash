# Load action

1. Read the argument after `load`:
   - **A number:** find that row in `roadmap.md` and use its Spec column as the name.
   - **One word:** look for `context/features/<name>.md`, then `context/fixes/<name>.md`.
   - **Several words:** treat them as a short inline description and draft goals and slices from it.
   - **Nothing:** stop with "load needs a spec name, a roadmap number or a description".
2. If `current-feature.md` holds a feature that isn't Complete, stop and ask whether to replace it.
3. Check the roadmap row's "Depends on". If a dependency isn't `done`, say so and stop.
4. **If the spec file doesn't exist yet:** draft it from `context/features/_spec-template.md`, the roadmap row, and the `project-overview.md` sections it needs. Name the track (from the roadmap). On the fast track, the spec also holds a plan for every slice: files, tests and risks, as detailed as a gated slice plan, because approving the spec approves building them. Save it, show it, and STOP. Fill `current-feature.md` only after I approve the spec.
5. Read the spec, then only the `project-overview.md` sections it lists.
6. Fill `current-feature.md`:
   - H1: `# Current Feature: <name>`
   - Status: Not Started
   - Spec: the spec's path in backticks, never as an `@` import (that would auto-load it every session)
   - Goals: from the spec's requirements and acceptance criteria
   - Slices: the spec's slices as unchecked boxes
   - Notes: dependencies and open questions
   - Notes also name the track.
   - Last step: "Loaded. Waiting for /feature start."
7. Show the goals and slices, list any open questions, and STOP.

**Fast track:** when I approve the spec, fill `current-feature.md` and go straight on to the start action. No separate stop.

# Repository instructions

## How lessons teach

- In the Foundations patient study, label the measure “Outcome” or “Average outcome”. Keep day numbers on the timeline when they explain timing. Omit the follow-up day from outcome labels, instructions and accessible descriptions once the comparison is established.

- Before revising a Foundations activity, read the [Module 4 design lessons](docs/visual-lesson-tracker.md#what-to-carry-forward-from-module-4). Check the preceding activities in the running course or source. State what learners already know, what changes here, and what question leads into the next activity. Reuse a familiar comparison when it helps reveal the new idea.
- Show the quantities learners need to compare directly on the chart. A gap belongs between the marks it measures. Remove repeated readouts and incidental precision. Keep the direction, units and population clear.

- Build each activity around one takeaway. Decide what the learner should be able to explain after exploring it. For example, “As overlap shrinks, the estimates spread out.”
- Introduce the scene one step at a time. Say who the patients are, what each mark represents, and what the control changes when those details first matter. Label a subset in terms the learner already knows, such as “the sickest patients.”
- Let the learner try a change and see its consequence immediately. Selecting a node can show which patients enter the comparison and how the estimate moves. In guided exploration, let students try again freely. Save graded adjustment-set questions for the quiz.
- Choose a visual that reveals the takeaway. For bias, show the estimate and the simulated true effect on a common scale. For variability, show the spread across repeated estimates. Keep the control, the comparison, and its reference easy to follow on a phone.
- Put one short interpretation beside the result. Name the concept once the learner can see it. Use everyday language for what happened and precise terminology for what it means.
- Give optional explanations a question the learner might actually ask, such as “Why does the estimate disappear?” If the answer covers several questions, give each a short heading and answer. Keep only the detail needed to explain the mechanism or its limits.

## Finding the current work

- Check `git status --short --branch` and `git worktree list` before editing. The checkout named `causal-sandbox` may be an older feature branch; use the task's worktree, or start new work from freshly fetched `origin/main`.
- Read the relevant existing decisions: [curriculum](docs/education.md), [color conventions](docs/color-conventions.md), and [sandbox behavior](docs/sandbox.md). Verify implementation status against the current code before treating a planned item as implemented.
- Lesson display order differs from legacy numeric IDs. Use topic URLs (`?lesson=mediator`, for example) when referring to lessons; preserve existing URL compatibility when reordering.

## Educational content: no voda

- Every sentence must explain a concept, guide an action, interpret a result, or state a necessary limitation. Remove filler and repetition.
- Keep wording concise and natural without sacrificing scientific precision. Shorten long sentences when no meaning is lost.
- Limit visible text to the current learning objective. Put deeper explanations, equations, and assumptions in optional detail.
- Apply these rules to the app, documentation, and plans. Useful text can still overwhelm when too much is shown at once.
- Prefer the shortest explanation that preserves understanding. Cut repetition and filler, not the reasoning bridge a learner needs. Hard or counterintuitive concepts may justify more text, especially a concrete, detailed example that shows why the result occurs. Do not give every method the same amount of explanation or a worked example by default.
- Optional detail must add meaning too. Remove redundant explanation rather than merely moving it behind another disclosure.
- Do not use long tables of participants, resamples, or study results as learner-facing inspection views. Show the pattern with a graph and expose individual values through the visual when useful; do not hide a data dump in an expandable section.
- Use interaction only when changing or selecting something reveals a relationship the static view cannot. If a chart already carries the lesson, remove selectors and generated case narration; keep richer inspection in an optional chapter.

## Work order

- Settle lesson order, objectives, prerequisites, and general flow before polishing wording or visuals.
- During structural work, change copy only where needed for correct transitions or scientific meaning.
- Reuse implemented lessons and existing PR work. Once the structure is settled, address wording, equations, colors, spacing, and result styling.

## Validation

- Make published experiments discoverable: register them in `src/lesson-catalog.js`, include them in the topic browser and search, link them from the relevant prerequisite lesson, and provide a return path. A built standalone page alone is not a finished learner entry point.

- Use the existing npm commands and [browser setup](CONTRIBUTING.md#browser-checks). Browser tests need a separately running server from the worktree being tested.
- For statistical changes, check the estimand and identification assumptions separately from model specification. Reuse repeated-sample tests for claims about estimator behavior; one seeded example cannot establish a general ranking.
- For UI changes, inspect the affected lesson or sandbox on desktop and a narrow screen, including keyboard interaction. Automated smoke tests do not establish that the teaching flow is clear.

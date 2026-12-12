---
name: be-delusional
description: Rewrite a tame task for jeffkazzee.dev into one with a target an order of magnitude bigger (10x to 100x faster or smaller, half the code deleted, every case covered, or every invariant proved), locked to a hard invariant and a proof bar this repo can check. It names the modest ceiling the request settles for, picks the lever, sets the guardrail and the verification, then writes the new prompt and stops for approval. Run only when invoked as /be-delusional.
argument-hint: <task or improvement idea>
disable-model-invocation: true
---

# Be delusional

Adapted from [DannyMac180/skills `be-delusional`](https://github.com/DannyMac180/skills/tree/main/be-delusional)
(MIT, Copyright 2026 Dan McAteer, published by Attention Heads). It is
inspired by [Lauren Tan (@poteto)](https://x.com/poteto/status/2126754224843473374):
"your prompts should feel a little delusional."

A prompt that asks for a small gain gets a small tweak. A prompt that asks for
100x makes the agent profile, redesign and delete whole layers. Landing a third
of the way to 100x still beats a 20% goal, but only when the big target is tied
to an invariant that cannot bend and a check that cannot be faked.

This skill writes a prompt. It never runs that prompt.

## Input

The task is `$ARGUMENTS`. If that is empty, use the user's latest request in
this conversation. If there is none, ask for the task in one line and stop.

Ground the target in real numbers before you escalate. Read only what the task
touches:

- Page weight: `node scripts/check-budget.mjs` on a built `dist/`. It prints
  four home page lines (`code` for HTML, CSS and JS gzipped, `fonts`,
  `heroPhone` and `total`), each against its limit. Name the line the task
  escalates. Row A9 in `.claude/skills/verify/acceptance.md` holds `code`
  under 60 KB.
- Build and tests: the `build` script in `package.json`, and the
  `scripts/*.test.mjs` suites.
- Visitor behaviour: the journeys in `.claude/skills/verify/acceptance.md`.
- History: `git log` for the files the task names.

Reading is fine. Do not install, build or edit to gather a baseline. If a
number would need a build, say that the rewritten prompt measures it first.

## Rules

- **Push the same axis harder.** Escalate speed, size, simplicity, coverage,
  reliability or rigor. Never add features or side quests.
- **Every extreme target gets a guardrail.** An extreme target with no guardrail
  breaks things. With one, it forces better work.
- **Make it falsifiable.** Use numbers (`10x`, `50% deleted`, `0 remaining`),
  "every" or "all", or a formal criterion. Words like "world-class" or
  "dramatically better" are not allowed.
- **The gates never shrink.** A bigger target never permits skipping the Git
  contract in `AGENTS.md`: one task branch from `origin/dev`, no push to `main`
  or `prod`, an independent exact-head verify receipt, the `CI` workflow's
  `check` job, and Jeff's approval of the head before any merge.

## Steps

Answer these four briefly before you rewrite:

1. **The tame ceiling.** What small gain does the request settle for, and what
   local tweak would it invite?
2. **The lever.** Pick the sharpest mode, or two that reinforce each other, and
   state the new target:
   - **10x to 100x leap.** Push a metric far past tuning: page bytes, JS
     shipped, build time, time to first paint or request count.
   - **Radical subtraction.** Delete 50% or more of the components, CSS,
     scripts, dependencies or workflow steps, and keep every required behaviour.
   - **Total systematization.** Turn one fix into a sweep: every past bug in
     `git log` becomes a test, every page in the sitemap is covered, every
     link is checked.
   - **Exhaustive proof or counterexample.** Find the implicit invariants (CSP
     origins, canonical URLs, feed parsing), then prove each one or produce a
     concrete counterexample.
3. **The hard invariant.** What must stay true so the push cannot cheat? The
   default for this site is that every row in `acceptance.md` still passes,
   URLs and canonicals stay the same, and the gates above hold. Pages the task
   does not mean to change stay byte-identical to live (A11). The prompt has
   to name every page it means to change, so the verifier can tell an intended
   `CHANGED` line from a regression. Some `CHANGED` lines exist before any
   change: on 2026-12-01, `/blog/` differed from live by two spaces between
   tags, because live serves the Writing route's own render. So the prompt
   has the baseline run on `origin/dev` record those lines, then names them
   as already there, not caused by the task. Add the invariant that is
   specific to the task, including the one that stops a counter from being
   gamed (such as
   loosening `check-budget.mjs` or moving bytes out of what it counts).
4. **The proof bar.** What objective result proves success? The default is
   `.claude/skills/verify/scripts/run-all.sh` printing `VERIFY_RESULT=pass` on
   the exact PR head, run by a session that did not build the change, plus a
   green `CI` `check` job on that head. Add the task's own metric, such as before and after budget output, a diff stat or
   test counts. Also name the **honest floor**: if a real wall stops the full
   target, what evidence shows the true ceiling, so the agent stops with a
   verified win instead of a faked one?

## Rewrite

Put the new prompt in one fenced block the user can copy or run, in the
user's voice and no longer than its required parts need. It must include:

- the target, as a number or with "every" or "all"
- the baseline it is measured from
- the hard invariant
- the proof bar, with the duty to prove the true ceiling if the target turns
  out to be impossible

Then stop. In one line, offer to run it. Do not start until the user says so.

## Examples

```
/be-delusional Trim a few KB off the home page.
/be-delusional Clean up the Writing page components.
/be-delusional Add a test for the Substack feed bug we just fixed.
```

---
name: simple-factory
description: Advance one existing software task to a reviewable diff in a GitHub repository, an Entire Trail, or a repository using both. Use for GitHub Projects backlogs, agent handoffs, deploy-failure triage, and issue-to-review work with the project's GitHub templates.
---

# Simple Factory

Start with the issue, PR, Trail, or repository the user supplied. Finish one useful unit per invocation. An existing agent can use this skill in its checkout without setting up another service.

## Use the project's templates automatically

Read the target's instructions, active issue form and PR template on its task base. For each operation load the matching sibling skill and its required references. Use the project's enrolled copy in `.agents/skills/` or `.claude/skills/`, or its configured catalogue at the approved revision. For a personal checkout use its Jeff-Kazzee/github-skills catalogue. For an organisation checkout use its own enrolled bundle and manifest pin. Resolve relative references inside the selected copy. Prefer the local form and project rules where a shared example differs. If a required template is unavailable, name the missing path and retain the draft.

| Operation | Skill to load |
| --- | --- |
| Task branch or promotion | `github-flow` for task work, `git-flow` for promotion |
| Issue, incident or handoff comment | `issues-and-releases` |
| Commit and attribution trailers | `commit` |
| PR body and risk assessment | `pr-template` and `review-gate` |
| Review feedback or an ongoing PR watch | `review-comments` or `babysit-pr`, respectively |

## Run one job

1. **Find the work.** Read applicable repository rules, approval policy, holds, and the latest handoff. Identify the repository, base, current branch and full head, owner, scope, and one observable done condition. Check worktrees, active sessions where visible, open PRs or Trails, and overlapping diffs. Prioritize a pending review that unblocks other work. If ownership is unclear or a writer is active, inspect their receipts and return a handoff. Recheck the owner and head before editing.
2. **Choose the review surface.** For GitHub, inspect the PR head, base, checks and reviews through the authorized connector or `gh pr view`. For an Entire checkout, inspect `entire status` and the existing branch's `entire trail show` when available. An Entire-native change may have only a Trail. For a mirrored repository, reuse the existing review objects and match their revisions before combining evidence. Record a real checkpoint when the project requires one. Missing access or a missing required checkpoint leaves that gate unverified. Use local Git and a diff when remote reads are unavailable.
3. **Make one change.** As sole writer, work on the authorized task branch or an isolated local branch. Follow the smallest failing case to a bounded fix, run the focused check, then the checks the repository requires. Preserve other owners' changes. Inspect the diff and run `git diff --check` (also `--cached` for staged changes). If the branch moves, refresh and reassess. For a recurring failure, exercise a proposed guardrail against both a passing and failing case in isolation.
4. **Verify the revision.** Read the review head again. For each required CI job, eval, approval, or checkpoint, verify the actual outcome, its source, and the revision it covers. Compare full commit IDs using `python3 <skill-dir>/scripts/match-head.py REVIEW_HEAD_SHA RECEIPT_SHA [RECEIPT_SHA ...]` when Python is available, where REVIEW_HEAD_SHA is the full head you just read (for a GitHub PR, `gh pr view --json headRefOid -q .headRefOid`). A passing comparison only proves equality. For merge-ref CI, verify the provider's mapping to the current head and base. Record local tests on an uncommitted diff as local evidence only. A skipped job, absent review, stale green run, or unrelated checkpoint cannot satisfy a required gate.
5. **Hand off privately.** Return the owner, task link, base and head, diff or existing review link, check outcomes and receipts, outstanding gate, and next action. If a live destination or publication lacks specific authorization, keep the diff local. Opening an Entire Trail may publish a branch. Before any gated operation, give the exact target, action, impact, and rollback to the authorized approver. Preserve holds on merge, release, access, spend, review approvals, and external communication. A dry run or silence grants no permission. Keep raw transcripts and secrets out of receipts.

## Track the work

- Reuse the issue and linked PR. With an enrolled GitHub Project, use its equivalent of Backlog, In progress, Review and Done. Set Current agent when a worker actually takes the job. A selection records ownership. Dispatch through a supported assignment only when authorised to start that session. Name the human reviewer per PR, in either direction. On a solo project follow its review policy.
- Append one handoff per pass to the issue or existing Trail. Record job type, agent and known model, action, revision or run link, then the actual review outcome or “awaiting review.” Use the template's attribution fields and trailers. Reuse the same entry on retry. Preserve earlier workers when ownership changes. If posting needs approval, return the exact draft and destination. Keep the same record privately when the board is unavailable.
- For a rotation decision, compare completed passes for the same job type. Link repeated agent-caused rework and distinguish it from changed requirements or infrastructure failures. Respect a maintainer's pause for that agent and job type on the next assignment.
- When configuring an authorised board, reuse its issue intake and closure workflows. Use the real production deployment failure event for incident intake. Identify an open incident by repository, production environment and failing deploy job. Create one issue using the bug form, or append the new attempt link to the existing issue. Deduplicate redeliveries by run and attempt, and serialize concurrent updates for that incident. Keep PR check failures on the PR. An agent invocation can process observed events; ongoing monitoring requires a configured workflow.

## Learn from a run

Keep ordinary job history in its issue or Trail. When a surprising failure, near miss, or useful success could change a future decision, add a short, redacted case to the project's private review corpus: what the agent could see, the expected action and why, and the observed outcome when known. Link the original receipt where access permits. Reuse or revise an equivalent case. Keep client material in its own project.

Use the [starter cases](references/review-cases.md) when evaluating a workflow change or comparing agents. Give each agent only the same input, record its first decision, then compare with the expected result. Record agent, model when known, and skill revision. Replay the affected cases before adopting a rule change. Propose the smallest change supported by the evidence and record the maintainer's decision. Consult cases on demand.

Example invocation: “Use Simple Factory on issue 42. Reuse any existing PR or Trail. Stop at a tested diff.”

## Multi-agent runs

A project can define a run of this skill with separate foreman, builder and verifier agents as an [Open Factory Spec](https://github.com/warpdotdev/open-factory-spec) v0.1 tree. Each worker in that run still follows this skill.

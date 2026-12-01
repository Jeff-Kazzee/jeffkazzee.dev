# Agent instructions for jeffkazzee.dev

The site is static Astro output with a native Vercel Writing route. Production is currently `main`; the planned rename is `prod`. Confirm the Vercel production branch during the operational switch.

Follow applicable machine Git guidance in `~/AGENTS.md` when present. This repository's workflow governs ownership, verification, and landing; no weaker instruction waives an applicable check or approval. Task branches start from `origin/dev` and squash-merge into `dev`. Promotions from `dev` to the active production branch (`main` or `prod`) use a separate pull request and a merge commit. Each merge waits for Jeff's approval after an independent exact-head receipt passes.
Use the [GitHub Flow skill](https://github.com/Jeff-Kazzee/github-skills/blob/649e340019a49f29d27bc940f0822d2c815dff8e/github-flow/SKILL.md) for task pull requests into `dev` under this repository's Git rules.

## Verify

Before a change is called done, a session that did not build it runs the verify
skill in `.claude/skills/verify/` on the exact pull request head. Its answer key is
`acceptance.md` on the independently fetched production ref. Use `.claude/skills/verify/scripts/fetch-production.sh` before verification. Run it on a Linux build host.

## Git contract

### Start
- Work one task at a time. Jeff, or one repository delegate he explicitly names, assigns one active writer per task and serializes assignments and transfers in one authoritative private ownership record. A GitHub issue or pull request identifies scope, not ownership. For work with neither, the assigning authority creates a durable private task reference before assigning a writer. Record the task reference, writer, base, branch, worktree and current head before editing.
- Reconcile existing claims, refs, worktrees and evidence before transferring work. Record the prior writer's release or the assigning authority's explicit resolution, and the incoming writer's acceptance of the assignment and the existing refs and evidence. An unavailable claim tool is not a release. If the record is missing, conflicting or unavailable, or another writer may still be active, stop read-only until the authority resolves it.
- Reuse the assigned worktree and branch for work already in progress. For new work, start from `origin/dev` in an isolated worktree on `task/<issue-number>-<slug>` when an issue exists, or `task/<slug>` otherwise. Do not create a second issue or branch for the same work.

### While working
- Every commit ends with the trailers `Task: <issue number or approved work reference>`, `Agent: <role>`, `Agent-Session: <runtime>:<session id>`. Use non-sensitive identifiers only.
- Record material steps and test evidence privately unless publication is approved. Check whether a push or pull request could trigger automatic builds or deployments before asking for publication approval.

### Finishing
- After publication approval, open or update the task pull request into `dev`. The independent repository verifier described above and the GitHub Actions workflow `CI` (job `check`) are both mandatory, even if branch protection does not require them. The independent receipt records the exact head and reviewed base, production answer-key SHA, commands, results and evidence. Confirm that hosted CI passed and its uploaded tested SHA matches the PR head. The writer cannot supply the independent verdict.
- A review finding must include a reproducible check against the current head. Before landing, serialize the operation through the assigning authority and reread the live base and head, independent receipt, exact-head CI, all other required checks and reviews, and Jeff's approval of that head after review. Stop if anything is missing, stale, failed, unverifiable, or has unresolved blockers. A changed head invalidates the receipt and approval. A changed base requires rechecking integration and renewing affected evidence before landing.
- Use the normal GitHub PR merge with an expected-head guard and the merge method for the destination above. Stop if the reviewed head cannot be enforced; never bypass protections. After landing, verify the PR merge result and destination commit. A PR that changes these rules does not grant itself an exception from the rules on its base.

### Never
- Never push `refs/entire/*` or `refs/notes/*` to this public remote.
- Never put a transcript, email address, or secret in a commit, pull request, or comment.
- Never push to `main` or `prod` directly or force-push a branch outside your recorded ownership. Force-push or delete a ref only with separate owner approval, a fresh ref and dependency check (including other worktrees and open or stacked PRs), and an operation that fails if the remote tip differs from the expected SHA. Delete only confirmed disposable, landed task refs with no dependencies, never protected or long-lived refs. Keep the ref if any condition cannot be enforced.

Get explicit owner approval before any external publication, merge, production deployment, access or settings change, destructive action, or spending.

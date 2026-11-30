# Agent instructions for jeffkazzee.dev

The site is static Astro output with a native Vercel Writing route. Production is currently `main`; the planned rename is `prod`. Confirm the Vercel production branch during the operational switch.

Follow applicable machine Git guidance in `~/AGENTS.md` when present. This repository's workflow below governs task ownership, verification, and landing. Task branches start from `origin/dev` and squash-merge into `dev`. Promotions from `dev` to the active production branch (`main` or `prod`) use a pull request and a merge commit. Each merge waits for Jeff’s approval after an independent exact-head receipt passes.
Use the [GitHub Flow skill](https://github.com/Jeff-Kazzee/github-skills/blob/649e340019a49f29d27bc940f0822d2c815dff8e/github-flow/SKILL.md) for task pull requests into `dev` under this repository's Git rules.

## Verify

Before a change is called done, a session that did not build it runs the verify
skill in `.claude/skills/verify/` on the exact pull request head. Its answer key is
`acceptance.md` on the independently fetched production ref. Use `.claude/skills/verify/scripts/fetch-production.sh` before verification. Run it on a Linux build host.

## Git contract

### Start
- Work one task at a time. Before editing, use the existing GitHub issue or pull request to confirm scope and one writer. Record the writer, base, branch, and worktree in the approved tracker or a private handoff. If ownership is unclear or another writer is active, stop at a read-only handoff.
- Reuse the approved worktree and branch for work already in progress. For new work, start from `origin/dev` in an isolated worktree on `task/<issue-number>-<slug>` when an issue exists, or `task/<slug>` otherwise. Do not create a second issue or branch for the same work.

### While working
- Every commit ends with the trailers `Task: <issue number or approved work reference>`, `Agent: <role>`, `Agent-Session: <runtime>:<session id>`. Use non-sensitive identifiers only.
- Record material steps and test evidence privately unless publication is approved. Check whether a push or pull request could trigger automatic builds or deployments before asking for publication approval.

### Finishing
- After publication approval, open or update the task pull request into `dev`. A different session runs the verifier against the exact head and records the full commit SHA, commands, results, and evidence. The writer must not supply the independent verdict.
- A review finding must include a reproducible check against the current head. A changed head invalidates the old verification receipt. Do not merge with missing or failed required checks, unresolved required reviews, or without Jeff's approval of the final head.

### Never
- Never push `refs/entire/*` or `refs/notes/*` to this public remote.
- Never put a transcript, email address, or secret in a commit, pull request, or comment.
- Never push to `main` or `prod` directly. Do not force-push or delete a branch or ref without explicit owner approval and a check of the exact current ref and its dependencies.

Get explicit owner approval before any external publication, merge, production deployment, access or settings change, destructive action, or spending.

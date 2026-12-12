---
name: e2b-sandbox
description: Runs a build, test or browser check in a clean E2B cloud sandbox, billed to the right home's E2B workspace, with the key kept outside the sandbox. Use when a task asks for E2B, a clean or repeatable sandbox run, or an isolated build or end-to-end test. Not for running a project's normal local checks.
---

# E2B sandbox

Each home (for example an agency home and a personal home) has its own E2B workspace
and its own key. A run uses the key of the home the work belongs to and never borrows
the other's. The runner script on your machine holds the key. The sandbox gets code
and test-only values, nothing from production.

`scripts/e2b.mjs` below means the script in this skill's folder. Run it with Node 22.18+
or 24.2+.

## 1. Pick the home

```sh
node scripts/e2b.mjs home --dir <the work's folder>
```

It prints the home whose configured folder holds the work. When it exits 2 (the folder
is in no home), ask the person you work with which home pays for the run, and use that
name.

Done when you have one home name.

## 2. Check the key

```sh
node scripts/e2b.mjs check <home>
```

A missing key stops the run. Ask once for that home's key, entered by the person:

- in their own terminal on this machine: `node <skill>/scripts/e2b.mjs set-key <home>`
  (hidden input), or
- through your harness's secret input, then `node scripts/e2b.mjs set-key <home> < <secret file>`
  without opening the file.

Keys arrive only through those two routes, never in chat, a ticket or a file you read.

Done when `check` says the key is accepted. Note the sandboxes already running.

## 3. Price it and confirm the credit

```sh
node scripts/e2b.mjs cost --minutes <limit> [--vcpu 2] [--gib 4]
```

The API cannot show credit, plan or payment method. Tell the person the ceiling and
the home, and ask them to read **Remaining Credit** on that workspace's E2B dashboard.
Go ahead when the credit covers the ceiling. With a card on file and too little credit,
the run would be billed: stop until they agree to that charge. Spending agency money
also needs a founder's yes under the agency home's rules.

Done when the person has confirmed the credit covers this run.

## 4. Write the runner

Put the runner in a scratch folder outside every repository, install `e2b` there, and
use `scripts/sandbox.mjs`:

```js
import { Sandbox } from "e2b";
import { withSandbox, installNode, uploadGitArchive, sh } from "<skill>/scripts/sandbox.mjs";

await withSandbox(Sandbox, { home: "personal", minutes: 30 }, async (sbx) => {
  await installNode(sbx, "24.11.1");                 // the project's pinned version
  await uploadGitArchive(sbx, "<checkout>", "<full sha>");
  await sh(sbx, "cd /home/user/app && npm ci && npm test");
});
```

- One sandbox per run, with the limit you priced. `withSandbox` kills it in `finally`.
- Code goes in by `git archive` of the exact commit: no Git token in the sandbox.
  `uploadGitArchive` refuses a commit that tracks a credential-looking file such as
  `.env.production` or a `.pem`. Pass `allow` only for a file you have read and know
  holds no credential.
- Only test-only credentials enter the sandbox, written there by the runner. Production
  keys, `.env` files and any key that can also reach production stay out.
- Run it detached (`setsid nohup node runner.mjs > runner.log 2>&1 &`) and wait on the
  log, so a dropped connection cannot orphan a sandbox.
- Print and save results. Never print a key or a secret file.

Read [references/gotchas.md](references/gotchas.md) before the first run in a session.

Done when the runner has finished and its log shows the sandbox killed.

## 5. Close out

```sh
node scripts/e2b.mjs check <home>
```

Done when no sandbox from this run is still running, the scratch folder is deleted or
its kept evidence is named, and your report lists each sandbox ID, its minutes and the
home it was billed to.

## On linveo-16gb

Jeff's server keeps the config in `~/.config/e2b/`: `homes.json` maps `agency` to
`~/work/agency`, `~/highsignalsociety.com` and `~/wiki`, and `personal` to
`~/work/personal`, `~/jeffkazzee.dev` and `~/family-history-site`. A worktree under
`~/workspace/` is in neither, so name its home. Both homes share one E2B workspace until
Jeff creates a second. Replacing one home's key is `set-key <home>`.

On a machine without this config, such as Ethan's, stop at step 2 and tell the founder.

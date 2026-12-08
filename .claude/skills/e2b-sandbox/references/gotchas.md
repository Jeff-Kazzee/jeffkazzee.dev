# E2B gotchas

Found in real runs on 2026-12-01. Each one cost a sandbox.

## Node in the sandbox

- The default image ships Node 20. Install the project's version into its own folder
  (`installNode` uses `/opt/node`).
- Extracting a Node tarball over `/usr/local` leaves an npm that exits 1 with no message.
- `commands.run(..., { envs: { PATH } })` did not change PATH. Prefix each command with
  `export PATH=/opt/node/bin:$PATH;` (`sh` and `withPath` do this). Without it `npm ci`
  passes on the image's Node 20 and the build then fails the engines check.

## Users and files

- Commands run as `user` (home `/home/user`, in sudo) unless you pass `user: "root"`.
  Use root only for system changes such as `/etc/hosts` or apt packages.
- A tool installed as root lands in `/root`. Playwright installed that way is missing
  for `user`. Install browsers as the user who runs the test, and system packages
  (`npx playwright install-deps`) as root.

## Unresolved: Playwright install hangs

Twice, `npm i playwright` run as `user` hung until its time limit. Both times
`wrangler dev` was already running in the background. In an earlier sandbox the same
install, run as root with the browser download and the dev server also running,
finished in 89 s. The cause is not known. Give each install step its own short
`timeoutMs`, and record what you find.

## Time limits

- `Sandbox.create({ timeoutMs })` is the sandbox's life, at most 1 hour on Hobby and
  24 hours on Pro. Each `commands.run` has its own `timeoutMs` (default 60 s in the
  SDK). A step that outlives it throws
  `deadline_exceeded` while the command may still be running inside.
- Network speed varies between sandboxes. One run took 5 minutes to start a dev server
  that took 4 seconds in the previous one.

## Local servers and stubs

- To fail an outbound call without touching the real service, point its host at
  `127.0.0.1` in `/etc/hosts` (as root) and run a local stub there. A self-signed
  certificate makes the TLS call fail, which counts as a network failure, not an HTTP
  error.
- A background command started with `background: true` keeps running until the sandbox
  dies. Write its output to a file you can read later.

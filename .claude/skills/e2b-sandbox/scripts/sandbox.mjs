// Runner helpers for the e2b-sandbox skill. Import them from a runner script that has the `e2b`
// package installed in its own folder, and pass in its Sandbox class:
//
//   import { Sandbox } from "e2b";
//   import { withSandbox, installNode, uploadGitArchive, sh } from "<skill>/scripts/sandbox.mjs";
//   await withSandbox(Sandbox, { home: "personal", minutes: 30 }, async (sbx) => { ... });
//
// The key is read here, on the machine running the runner, and never written into the sandbox.
import { execFileSync } from "node:child_process";
import { readKey, withPath } from "./e2b.mjs";

/** Quotes one value as a single POSIX shell word. */
export const shq = (value) => `'${String(value).replace(/'/g, `'\\''`)}'`;

/**
 * Creates one sandbox with a hard time limit, runs `work`, and always kills the sandbox. When the
 * kill fails, it throws an error naming the sandbox, which may still be running and billing, with
 * the work's own error as its cause.
 */
export async function withSandbox(Sandbox, { home, minutes = 30, log = console.log }, work) {
  const sbx = await Sandbox.create({ apiKey: readKey(home), timeoutMs: minutes * 60_000 });
  const started = Date.now();
  log(`sandbox ${sbx.sandboxId} created for "${home}", ${minutes} min limit`);
  let result;
  let failure;
  try {
    result = await work(sbx);
  } catch (error) {
    failure = error;
  }
  try {
    await sbx.kill();
  } catch (killError) {
    throw new Error(
      `could not kill sandbox ${sbx.sandboxId}: it may still be running until its ${minutes} min limit. Kill it from the E2B dashboard. (${killError.message})`,
      { cause: failure ?? killError },
    );
  }
  log(`sandbox ${sbx.sandboxId} killed after ${Math.round((Date.now() - started) / 1000)} s`);
  if (failure) throw failure;
  return result;
}

/** Runs a shell command with the sandbox's own Node first on PATH. Throws on a non-zero exit. */
export function sh(sbx, command, opts = {}) {
  return sbx.commands.run(withPath(command), { timeoutMs: 10 * 60_000, ...opts });
}

/**
 * Installs Node into /opt/node. Extracting over the image's own Node in /usr/local leaves an npm that
 * exits 1 without a message, so keep the two apart.
 */
export async function installNode(sbx, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`bad Node version: ${version}`);
  await sbx.commands.run(
    `set -e; mkdir -p /opt/node; curl -fsSL https://nodejs.org/dist/v${version}/node-v${version}-linux-x64.tar.xz | tar -xJ -C /opt/node --strip-components=1`,
    { user: "root", timeoutMs: 5 * 60_000 },
  );
  const { stdout } = await sh(sbx, "node -v");
  if (stdout.trim() !== `v${version}`) throw new Error(`expected Node v${version}, got ${stdout.trim()}`);
}

/** File names that usually hold credentials. A tracked file is not proof that it is safe to copy. */
const SECRET_NAMES = [
  /(^|\/)\.env(\..+)?$/i,
  /(^|\/)\.dev\.vars(\..+)?$/i,
  /(^|\/)\.npmrc$/i,
  /(^|\/)\.netrc$/i,
  /\.(pem|key|p12|pfx|jks|keystore)$/i,
  /(^|\/)id_(rsa|dsa|ecdsa|ed25519)$/i,
  /(^|\/)(credentials|service[-_]?account|secrets?)[^/]*\.json$/i,
];
const SAFE_EXAMPLES = /(^|\/)\.env\.(example|sample|template)$/i;

/** The paths that look like credentials, minus example files and the ones the caller allows. */
export function secretLikePaths(paths, allow = []) {
  return paths.filter((path) => SECRET_NAMES.some((re) => re.test(path)) && !SAFE_EXAMPLES.test(path) && !allow.includes(path));
}

/**
 * Copies one commit into the sandbox with `git archive`, so a private repository needs no token
 * inside it. Refuses a commit whose tracked files look like credentials. Pass `allow` to name a
 * file you have checked holds none (a test fixture, for example).
 */
export async function uploadGitArchive(sbx, repoDir, rev, dest = "/home/user/app", { allow = [] } = {}) {
  // A large repository lists more than the 1 MB of output execFileSync allows by default.
  const tracked = execFileSync("git", ["-C", repoDir, "ls-tree", "-r", "-z", "--name-only", rev], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  })
    .split("\0")
    .filter(Boolean);
  const risky = secretLikePaths(tracked, allow);
  if (risky.length) {
    throw new Error(`refusing to copy ${rev} into E2B: these tracked files look like credentials: ${risky.join(", ")}`);
  }
  const tar = execFileSync("git", ["-C", repoDir, "archive", "--format=tar", rev], { maxBuffer: 512 * 1024 * 1024 });
  await sbx.files.write("/tmp/source.tar", tar);
  await sbx.commands.run(`mkdir -p ${shq(dest)} && tar -xf /tmp/source.tar -C ${shq(dest)} && rm /tmp/source.tar`);
  return dest;
}

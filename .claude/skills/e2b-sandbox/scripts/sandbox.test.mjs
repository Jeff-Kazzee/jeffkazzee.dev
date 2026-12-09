import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { writeKey } from "./e2b.mjs";
import { secretLikePaths, shq, uploadGitArchive, withSandbox } from "./sandbox.mjs";

let config;
const savedConfig = process.env.E2B_SKILL_CONFIG;
beforeEach(() => {
  config = mkdtempSync(join(tmpdir(), "e2b-skill-sbx-"));
  process.env.E2B_SKILL_CONFIG = config;
  writeKey("personal", "e2b_fakekey", config);
});
afterEach(() => {
  if (savedConfig === undefined) delete process.env.E2B_SKILL_CONFIG;
  else process.env.E2B_SKILL_CONFIG = savedConfig;
  rmSync(config, { recursive: true, force: true });
});

/** A stand-in for the e2b Sandbox class that records what the helpers do. */
function fakeSandbox({ killFails = false } = {}) {
  const calls = { created: [], killed: 0, writes: [], commands: [] };
  class Sandbox {
    static async create(opts) {
      calls.created.push(opts);
      return new Sandbox();
    }
    sandboxId = "fake123";
    files = { write: async (path, data) => calls.writes.push({ path, bytes: data.length }) };
    commands = { run: async (cmd) => (calls.commands.push(cmd), { stdout: "", stderr: "", exitCode: 0 }) };
    async kill() {
      calls.killed += 1;
      if (killFails) throw new Error("network down");
    }
  }
  return { Sandbox, calls };
}

const quiet = () => {};

test("withSandbox creates one sandbox with the home's key and limit, and kills it after the work", async () => {
  const { Sandbox, calls } = fakeSandbox();
  const result = await withSandbox(Sandbox, { home: "personal", minutes: 7, log: quiet }, async () => "done");
  assert.equal(result, "done");
  assert.deepEqual(calls.created, [{ apiKey: "e2b_fakekey", timeoutMs: 7 * 60_000 }]);
  assert.equal(calls.killed, 1);
});

test("withSandbox kills the sandbox when the work fails, and rethrows the work's error", async () => {
  const { Sandbox, calls } = fakeSandbox();
  await assert.rejects(
    withSandbox(Sandbox, { home: "personal", log: quiet }, async () => {
      throw new Error("build broke");
    }),
    /build broke/,
  );
  assert.equal(calls.killed, 1);
});

test("a failed kill names the sandbox, says it may still bill, and keeps the work's error", async () => {
  const { Sandbox } = fakeSandbox({ killFails: true });
  await assert.rejects(
    withSandbox(Sandbox, { home: "personal", minutes: 9, log: quiet }, async () => {
      throw new Error("build broke");
    }),
    (error) => {
      assert.match(error.message, /could not kill sandbox fake123: it may still be running until its 9 min limit/);
      assert.match(error.cause.message, /build broke/);
      return true;
    },
  );
});

test("withSandbox never creates a sandbox for a home with no key", async () => {
  const { Sandbox, calls } = fakeSandbox();
  await assert.rejects(withSandbox(Sandbox, { home: "agency", log: quiet }, async () => {}), /no key for home "agency"/);
  assert.equal(calls.created.length, 0);
});

test("credential-looking files are caught, examples and allowed files are not", () => {
  const paths = [
    ".env", ".env.production", "app/.env.local", ".dev.vars", ".npmrc", "certs/server.pem", "id_ed25519",
    "deploy/service-account.json", "config/credentials.prod.json",
    ".env.example", "src/env.ts", "README.md", "docs/keys.md", "test/fixtures/fake.pem",
  ];
  assert.deepEqual(secretLikePaths(paths, ["test/fixtures/fake.pem"]), [
    ".env", ".env.production", "app/.env.local", ".dev.vars", ".npmrc", "certs/server.pem", "id_ed25519",
    "deploy/service-account.json", "config/credentials.prod.json",
  ]);
});

test("uploadGitArchive refuses a commit that tracks a credential file, before anything is sent", async () => {
  const repo = mkdtempSync(join(tmpdir(), "e2b-skill-repo-"));
  try {
    const git = (...args) => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args]);
    git("init", "-q");
    mkdirSync(join(repo, "src"));
    writeFileSync(join(repo, "src", "index.js"), "1\n");
    writeFileSync(join(repo, ".env.production"), "TOKEN=x\n");
    git("add", ".");
    git("commit", "-q", "-m", "fixture");
    const { Sandbox, calls } = fakeSandbox();
    const sbx = new Sandbox();
    await assert.rejects(uploadGitArchive(sbx, repo, "HEAD"), /look like credentials: \.env\.production/);
    assert.equal(calls.writes.length, 0);
    // Named as checked, it goes through, and a destination with a space stays one argument.
    await uploadGitArchive(sbx, repo, "HEAD", "/home/user/my app", { allow: [".env.production"] });
    assert.equal(calls.writes.length, 1);
    assert.match(calls.commands[0], /mkdir -p '\/home\/user\/my app' && tar -xf \/tmp\/source\.tar -C '\/home\/user\/my app'/);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test("shell quoting keeps a value as one word, quotes included", () => {
  assert.equal(shq("a b"), "'a b'");
  assert.equal(shq("it's"), `'it'\\''s'`);
});

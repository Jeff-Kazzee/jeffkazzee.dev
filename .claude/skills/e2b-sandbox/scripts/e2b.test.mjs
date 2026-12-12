import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { costCeiling, formatCeiling, keyPath, readKey, resolveHome, withPath, writeKey } from "./e2b.mjs";

const script = fileURLToPath(new URL("./e2b.mjs", import.meta.url));
const scratch = () => mkdtempSync(join(tmpdir(), "e2b-skill-test-"));

test("a folder resolves to the home whose configured folder holds it", () => {
  const root = scratch();
  try {
    mkdirSync(join(root, "agency", "repo", "src"), { recursive: true });
    mkdirSync(join(root, "personal"), { recursive: true });
    mkdirSync(join(root, "elsewhere"), { recursive: true });
    const config = { homes: { agency: { paths: ["~/agency"] }, personal: { paths: ["~/personal"] } } };
    assert.equal(resolveHome(join(root, "agency", "repo", "src"), config, root), "agency");
    assert.equal(resolveHome(join(root, "personal"), config, root), "personal");
    assert.equal(resolveHome(join(root, "elsewhere"), config, root), undefined);
    // A sibling whose name starts the same is not inside.
    mkdirSync(join(root, "agency-old"));
    assert.equal(resolveHome(join(root, "agency-old"), config, root), undefined);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the deepest configured folder wins, and links resolve to their target", { skip: process.platform === "win32" }, () => {
  const root = scratch();
  try {
    mkdirSync(join(root, "real", "client"), { recursive: true });
    symlinkSync(join(root, "real"), join(root, "link"));
    const config = { homes: { outer: { paths: ["~/link"] }, inner: { paths: ["~/real/client"] } } };
    assert.equal(resolveHome(join(root, "link", "client"), config, root), "inner");
    assert.equal(resolveHome(join(root, "real"), config, root), "outer");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("home names are plain, so a key path cannot escape the config folder", () => {
  assert.throws(() => keyPath("../agency", "/cfg"), /bad home name/);
  assert.equal(keyPath("agency", "/cfg"), join("/cfg", "agency", "api_key"));
});

test("a stored key is private, trimmed, and read back", { skip: process.platform === "win32" }, () => {
  const dir = scratch();
  try {
    const { file, length } = writeKey("personal", "  e2b_example\n", dir);
    assert.equal(length, 11);
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.equal(readKey("personal", dir), "e2b_example");
    writeFileSync(file, "e2b_example", { mode: 0o644 });
    execFileSync("chmod", ["644", file]);
    assert.throws(() => readKey("personal", dir), /readable by other users/);
    assert.throws(() => readKey("agency", dir), /no key for home "agency"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("replacing a key never reuses a loose file or folder mode", { skip: process.platform === "win32" }, () => {
  const dir = scratch();
  try {
    mkdirSync(join(dir, "personal"), { mode: 0o755 });
    execFileSync("chmod", ["755", join(dir, "personal")]);
    writeFileSync(keyPath("personal", dir), "e2b_old", { mode: 0o644 });
    execFileSync("chmod", ["644", keyPath("personal", dir)]);
    const { file } = writeKey("personal", "e2b_new", dir);
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.equal(statSync(join(dir, "personal")).mode & 0o777, 0o700);
    assert.equal(readKey("personal", dir), "e2b_new");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("set-key stores piped input without printing it", { skip: process.platform === "win32" }, () => {
  const dir = scratch();
  try {
    const run = spawnSync(process.execPath, [script, "set-key", "agency"], {
      input: "e2b_secretvalue\n",
      env: { ...process.env, E2B_SKILL_CONFIG: dir },
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
    assert.doesNotMatch(run.stdout + run.stderr, /secretvalue/);
    assert.equal(readKey("agency", dir), "e2b_secretvalue");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("home exits 2 for a folder in no home", () => {
  const dir = scratch();
  try {
    writeFileSync(join(dir, "homes.json"), JSON.stringify({ homes: { agency: { paths: [join(dir, "agency")] } } }));
    const run = spawnSync(process.execPath, [script, "home", "--dir", dir], {
      env: { ...process.env, E2B_SKILL_CONFIG: dir },
      encoding: "utf8",
    });
    assert.equal(run.status, 2);
    assert.match(run.stderr, /in no configured home/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the cost ceiling uses the per-second list price", () => {
  // 2 vCPU and 4 GiB for 30 minutes: (2 x 0.000014 + 4 x 0.0000045) x 1800 = 0.0828
  assert.equal(costCeiling({ minutes: 30 }).toFixed(4), "0.0828");
  assert.equal(costCeiling({ minutes: 60, vcpu: 1, gib: 1 }).toFixed(4), "0.0666");
});

test("the shown ceiling rounds up to the next cent, never down", () => {
  assert.equal(formatCeiling(costCeiling({ minutes: 1 })), "$0.01"); // 0.00276
  assert.equal(formatCeiling(costCeiling({ minutes: 5 })), "$0.02"); // 0.0138
  assert.equal(formatCeiling(costCeiling({ minutes: 30 })), "$0.09"); // 0.0828
  assert.equal(formatCeiling(0.05), "$0.05"); // an exact cent stays put
  assert.equal(formatCeiling(0), "$0.00");
});

test("each sandbox command gets the sandbox's own Node first on PATH", () => {
  assert.equal(withPath("npm ci"), "export PATH=/opt/node/bin:$PATH; npm ci");
  assert.equal(withPath("node -v", "/opt/n"), "export PATH=/opt/n/bin:$PATH; node -v");
});

#!/usr/bin/env node
// E2B helper for the e2b-sandbox skill. No dependencies. It never prints a key.
//
//   node e2b.mjs home [--dir <path>]          which home a folder belongs to
//   node e2b.mjs set-key <home>               store that home's key (hidden input, or piped stdin)
//   node e2b.mjs check <home>                 key file safe and accepted; sandboxes running now
//   node e2b.mjs cost --minutes <n> [--vcpu 2] [--gib 4]   most a run can cost at list price
//
// Config lives in $E2B_SKILL_CONFIG or ~/.config/e2b: homes.json, and <home>/api_key (mode 600).
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";

export const configDir = () => process.env.E2B_SKILL_CONFIG ?? join(homedir(), ".config", "e2b");

/** List price per second, from https://e2b.dev/pricing on 2026-12-01. Check the page before relying on it. */
export const RATES = { vcpuPerSecond: 0.000014, gibPerSecond: 0.0000045 };

export function expandHome(path, home = homedir()) {
  if (path === "~") return home;
  return path.startsWith("~/") ? join(home, path.slice(2)) : path;
}

const real = (path) => {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
};

/** The home whose configured folder contains `dir` (the deepest match wins), or undefined. */
export function resolveHome(dir, config, home = homedir()) {
  const target = real(dir);
  let best;
  for (const [name, entry] of Object.entries(config.homes ?? {})) {
    for (const raw of entry.paths ?? []) {
      const root = real(expandHome(raw, home));
      const inside = target === root || target.startsWith(root.endsWith(sep) ? root : root + sep);
      if (inside && (!best || root.length > best.root.length)) best = { name, root };
    }
  }
  return best?.name;
}

export function loadConfig(dir = configDir()) {
  const file = join(dir, "homes.json");
  if (!existsSync(file)) throw new Error(`no ${file}: create it as the skill's SKILL.md describes`);
  return JSON.parse(readFileSync(file, "utf8"));
}

export function keyPath(home, dir = configDir()) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(home)) throw new Error(`bad home name: ${home}`);
  return join(dir, home, "api_key");
}

/** Reads a home's key. Refuses a key other users could read. */
export function readKey(home, dir = configDir()) {
  const file = keyPath(home, dir);
  if (!existsSync(file)) throw new Error(`no key for home "${home}" at ${file}`);
  if (process.platform !== "win32" && (statSync(file).mode & 0o077) !== 0) {
    throw new Error(`${file} is readable by other users: run chmod 600 on it`);
  }
  const key = readFileSync(file, "utf8").trim();
  if (!key) throw new Error(`${file} is empty`);
  return key;
}

export function writeKey(home, key, dir = configDir()) {
  const value = key.trim();
  if (!value) throw new Error("no key entered");
  const file = keyPath(home, dir);
  const folder = join(dir, home);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  if (process.platform !== "win32") chmodSync(folder, 0o700);
  // A fresh private file, then a rename over the old key: an old file's loose mode never
  // applies to the new value, and a failure leaves the old key in place.
  const temp = join(folder, `.api_key.${process.pid}.${Date.now()}`);
  try {
    writeFileSync(temp, value, { mode: 0o600, flag: "wx" });
    renameSync(temp, file);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
  return { file, length: value.length };
}

/** The most a run can cost at list price, in dollars. */
export function costCeiling({ minutes, vcpu = 2, gib = 4 }) {
  return (vcpu * RATES.vcpuPerSecond + gib * RATES.gibPerSecond) * minutes * 60;
}

/** The ceiling in dollars and cents, rounded up, so credit checked against it always covers the run. */
export function formatCeiling(dollars) {
  // Whole thousandths of a cent first, so float noise such as 0.0500000001 is not rounded up.
  const thousandthsOfCents = Math.round(dollars * 1e5);
  return `$${(Math.ceil(thousandthsOfCents / 1000) / 100).toFixed(2)}`;
}

/** Puts a Node install first on PATH. Sandbox commands ignore an `envs` PATH, so prefix each one. */
export function withPath(command, nodeDir = "/opt/node") {
  return `export PATH=${nodeDir}/bin:$PATH; ${command}`;
}

function readHidden(prompt) {
  if (!process.stdin.isTTY) return readFileSync(0, "utf8");
  return new Promise((done) => {
    process.stderr.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = "";
    process.stdin.on("data", (chunk) => {
      for (const ch of chunk.toString("utf8")) {
        if (ch === "\r" || ch === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stderr.write("\n");
          return done(value);
        }
        if (ch === "\u0003") process.exit(130);
        value = ch === "\u007f" ? value.slice(0, -1) : value + ch;
      }
    });
  });
}

function option(args, name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
}

async function main(args) {
  const [command, home] = args;
  switch (command) {
    case "home": {
      const dir = option(args, "dir", process.cwd());
      const found = resolveHome(dir, loadConfig());
      if (!found) {
        console.error(`${real(dir)} is in no configured home. Ask which home the work belongs to, then pass it by name.`);
        return 2;
      }
      console.log(found);
      return 0;
    }
    case "set-key": {
      if (!home) throw new Error("usage: set-key <home>");
      const key = await readHidden(`E2B API key for "${home}" (nothing shows as you type or paste): `);
      const { file, length } = writeKey(home, key);
      console.log(`Saved ${length} characters to ${file}, mode 600.`);
      return 0;
    }
    case "check": {
      if (!home) throw new Error("usage: check <home>");
      const response = await fetch("https://api.e2b.dev/v2/sandboxes", { headers: { "X-API-Key": readKey(home) } });
      if (!response.ok) {
        console.error(`E2B refused the "${home}" key: HTTP ${response.status}`);
        return 1;
      }
      const running = await response.json();
      console.log(`"${home}" key accepted. Sandboxes running now: ${running.length}`);
      for (const box of running) console.log(`  ${box.sandboxID} started ${box.startedAt}`);
      return 0;
    }
    case "cost": {
      const minutes = Number(option(args, "minutes"));
      if (!(minutes > 0)) throw new Error("usage: cost --minutes <n> [--vcpu 2] [--gib 4]");
      const vcpu = Number(option(args, "vcpu", 2));
      const gib = Number(option(args, "gib", 4));
      console.log(`At most ${formatCeiling(costCeiling({ minutes, vcpu, gib }))} for ${minutes} min at ${vcpu} vCPU and ${gib} GiB (list price).`);
      return 0;
    }
    default:
      console.error("commands: home, set-key <home>, check <home>, cost --minutes <n>");
      return 2;
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}

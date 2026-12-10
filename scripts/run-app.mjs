#!/usr/bin/env node
// Root-level app runner. Lets you pick which app under apps/ a task targets:
//
//   yarn dev                        -> runs the default app (ontoverse-demo-app)
//   yarn dev --app starter-verse    -> runs starter-verse instead
//   yarn build --app starter-verse  -> builds starter-verse
//   yarn start --app starter-verse  -> serves starter-verse
//
// Apps are standalone installs (not root workspaces): they depend on the
// published @ontoverse/* packages from npm and have their own yarn.lock, so each
// task runs inside the app's own folder (`yarn --cwd apps/<name> <task>`).
// Install an app's dependencies first: `yarn install:apps`.
// Usage: node scripts/run-app.mjs <task> [--app <name>]
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const DEFAULT_APP = "ontoverse-demo-app";
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appsDir = path.join(repoRoot, "apps");

/** Every apps/* directory that is a real app (has a package.json). */
function listApps() {
  return readdirSync(appsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => existsSync(path.join(appsDir, entry.name, "package.json")))
    .map((entry) => entry.name)
    .sort();
}

function fail(message) {
  console.error(`\n[run-app] ${message}\n`);
  console.error(`Available apps: ${listApps().join(", ")}`);
  process.exit(1);
}

const argv = process.argv.slice(2);
const task = argv[0];
if (!task) fail("Missing task (dev | build | start | lint | type-check).");

// Parse `--app <name>` / `--app=<name>` / `-a <name>` from the remaining args.
let app = DEFAULT_APP;
for (let i = 1; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === "--app" || arg === "-a") {
    app = argv[i + 1];
    i++;
  } else if (arg.startsWith("--app=")) {
    app = arg.slice("--app=".length);
  }
}

if (!app) fail("`--app` was given without a value.");
if (!listApps().includes(app)) fail(`Unknown app "${app}".`);

// Map each task to the shell command run from the repo root. Each runs the app's
// own package.json script, in the app's folder.
const appCommand = (script) => `yarn --cwd apps/${app} ${script}`;
const commands = {
  dev: appCommand("dev"),
  build: appCommand("build"),
  start: appCommand("start"),
  lint: appCommand("lint"),
  "type-check": appCommand("type-check"),
};

const command = commands[task];
if (!command) {
  fail(`Unknown task "${task}". Use one of: ${Object.keys(commands).join(", ")}.`);
}

console.log(`[run-app] task=${task} app=${app}`);
const child = spawn(command, { cwd: repoRoot, stdio: "inherit", shell: true });
child.on("exit", (code) => process.exit(code ?? 0));

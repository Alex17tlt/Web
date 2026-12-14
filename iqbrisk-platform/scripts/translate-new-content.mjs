// Translate Decision Style, Planning & Strategy, The Hidden Psychology of Justice, and their catalog cards.
// Finished files are skipped, so you can stop this and run it again.
//
// From iqbrisk-platform:
//   node scripts/translate-new-content.mjs
//   node scripts/translate-new-content.mjs --locales=pl,tr
//   node scripts/translate-new-content.mjs --dry-run
//   node scripts/translate-new-content.mjs --force
//
// The OpenRouter key is read from OPENROUTER_API_KEY, then .env, then .env.example.
// The key is not printed.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extra = process.argv.slice(2);
const dryRun = extra.includes("--dry-run");

function readKeyFile(name) {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) return "";
  const line = fs.readFileSync(file, "utf8").split(/\r?\n/).find((row) => row.startsWith("OPENROUTER_API_KEY="));
  if (!line) return "";
  return line.slice("OPENROUTER_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
}

function loadKey() {
  if (process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.length >= 20) return "environment";
  for (const name of [".env", ".env.example"]) {
    const value = readKeyFile(name);
    if (value.length >= 20) {
      process.env.OPENROUTER_API_KEY = value;
      return name;
    }
  }
  return "";
}

const source = loadKey();
if (!source && !dryRun) {
  console.error("OPENROUTER_API_KEY was not in the environment, .env, or .env.example.");
  process.exit(1);
}
if (source) console.log(`Using OpenRouter key from ${source}.`);

const child = spawn(
  process.execPath,
  [path.join(root, "scripts", "translate-locales.mjs"), "--new-content", ...extra],
  { cwd: root, env: process.env, stdio: "inherit" },
);
child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`Translation stopped (${signal}). Run the same command again to continue.`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});

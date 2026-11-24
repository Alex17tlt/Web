import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputName = "PROJECT_CONTEXT.md";
const outputPath = path.join(root, outputName);

const skipDirs = new Set(["node_modules", ".next", "out", "coverage", ".git", ".idea", "data", "iqbrisk-quiz", "ru-preview"]);
const extensions = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".json", ".html", ".md", ".sh", ".service", ".timer", ".example"]);
const omitBodies = new Set(["package-lock.json", outputName, "public/test/index.html"]);

const description = `IQBrisk is a membership platform in this folder (\`iqbrisk-platform\`). The git repo root is the parent \`Web\` folder, which only holds git metadata and IDE files.

Stack: Next.js 16 (App Router), React 19, next-intl, SQLite through Drizzle and better-sqlite3, magic-link sessions (jose), Zod. Payments use a fake provider in development.

Locales: en, de, fr, es, it. Shared copy lives in \`messages/<locale>.json\`. Account copy is in \`messages/account/\`, cancellation copy in \`messages/cancel/\`. \`src/i18n/messages.ts\` loads and merges those files.

Members sign in with an emailed link, not by typing an email alone. A session lasts 30 days. The account page edits avatar, username, and language. Cancellation is reason, feedback, an optional counter-offer (only when \`CANCEL_OFFER_PERCENT\` is set), then confirm. Access continues until the end of the current period. The German confirm button is "Jetzt kündigen".

Run the app with \`npm run dev\` from this folder. Apply schema changes with \`npm run db:push\`.
`;

function walk(dir, files) {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue;
    const full = path.join(dir, name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    const info = statSync(full);
    if (info.isDirectory()) {
      walk(full, files);
      continue;
    }
    if (name.startsWith(".env")) {
      files.push({ rel, kind: "env" });
      continue;
    }
    const ext = path.extname(name);
    if (!extensions.has(ext)) continue;
    if (omitBodies.has(name) || omitBodies.has(rel)) {
      files.push({ rel, kind: "omitted" });
      continue;
    }
    files.push({ rel, kind: "source", full });
  }
}

function envLines(full) {
  return readFileSync(full, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith("#"))
    .map((line) => {
      const eq = line.indexOf("=");
      const key = (eq === -1 ? line : line.slice(0, eq)).trim();
      return key ? `${key}=[redacted]` : null;
    })
    .filter(Boolean);
}

function fenceFor(text) {
  const runs = text.match(/`{3,}/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 3);
  return "`".repeat(longest + 1);
}

function language(rel) {
  const ext = path.extname(rel).slice(1);
  if (ext === "mjs") return "js";
  if (ext === "md") return "markdown";
  return ext;
}

const files = [];
walk(root, files);
files.sort((a, b) => a.rel.localeCompare(b.rel));

const tree = files.map((file) => {
  const note = file.kind === "omitted" ? "  (omitted: generated lockfile)" : file.kind === "env" ? "  (names only, values redacted)" : "";
  return `${file.rel}${note}`;
});

const parts = [
  "# IQBrisk project context",
  "",
  description.trim(),
  "",
  "## Project tree",
  "",
  "```text",
  ...tree,
  "```",
  "",
  "## Files",
  "",
];

for (const file of files) {
  parts.push(`### ${file.rel}`, "");
  if (file.kind === "omitted") {
    parts.push("Omitted. This is a generated lockfile, not application code.", "");
    continue;
  }
  if (file.kind === "env") {
    const lines = envLines(path.join(root, file.rel));
    parts.push("Values are redacted. Only the variable names are listed.", "", "```text", ...lines, "```", "");
    continue;
  }
  const text = readFileSync(file.full);
  if (text.includes(0)) {
    parts.push("Skipped: file looks binary.", "");
    continue;
  }
  const source = text.toString("utf8").replace(/\r\n/g, "\n");
  const fence = fenceFor(source);
  parts.push(`${fence}${language(file.rel)}`, source.endsWith("\n") ? source.slice(0, -1) : source, fence, "");
}

writeFileSync(outputPath, parts.join("\n"), "utf8");
const bytes = statSync(outputPath).size;
const included = files.filter((file) => file.kind === "source").length;
console.log(`${outputPath}`);
console.log(`${included} source files, ${bytes} bytes`);

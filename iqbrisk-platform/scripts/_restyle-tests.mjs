import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const jobs = [
  ["quick-iq-test/quick-iq-test/index.html", "content/tests/quick-iq/index.html"],
  ["spatial-thinking-test/spatial-thinking-test/index.html", "content/tests/spatial-thinking/index.html"],
];

const oldLogo =
  'const LOGO = `<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M18 6l-8 11h6l-2 9 8-11h-6z" fill="#fff"/></svg>`;';
const newLogo =
  'const LOGO = `<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#315cff"/><stop offset="1" stop-color="#7c3dff"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#lg)"/><path d="M18 6l-8 11h6l-2 9 8-11h-6z" fill="#fff"/></svg>`;\nconst BACK = `<a class="x" href="/tests" aria-label="Back to tests"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></a>`;';

const swaps = [
  ["#6D3DF2", "#315cff"],
  ["#5A2FD6", "#7c3dff"],
  ["#5D49EE", "#7c3dff"],
  ["#17C3A2", "#13b8a6"],
  ["#17142B", "#101827"],
  ["#6E6A85", "#5e6b7d"],
  ["#F6F4FD", "#eef3fb"],
  ["#F1ECFF", "#e7eeff"],
  ["#F3EEFF", "#eef3fb"],
  ["#EEF9F6", "#e7f6f4"],
  ["#CFC4FA", "#b7c6f8"],
  ["#C5B8F7", "#b7c6f8"],
  ["#DCD3FB", "#d5def5"],
  ["#C9B8FB", "#9eb0f0"],
  ["#C9C3E0", "#c5cedd"],
  ["#3A3652", "#3d4654"],
  ["#9A96AE", "#5e6b7d"],
  ["#0F9C81", "#0f9488"],
  ["#B9B4CC", "#b7c0ce"],
  ["#E8E5F3", "#e6edf8"],
  ["#C22F3A", "#e5484d"],
  ["rgba(109,61,242,.45)", "rgba(49,92,255,.45)"],
  ["rgba(109,61,242,.28)", "rgba(49,92,255,.28)"],
  // Lighter purple shading on the same shapes. Pink (#F2668B) stays: it is a separate cube face from teal.
  ["#8F6BF5", "#6d8cff"],
  ["#F4F0FF", "#f4f7ff"],
  ["#ECE6FF", "#e4ecff"],
  ["#E3DBFF", "#d4e0ff"],
  ["#EEE9FB", "#e0e8f6"],
];

function transform(src) {
  let s = src;
  if (!s.includes(oldLogo)) throw new Error("logo markup missing");
  s = s.replace(
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  );
  s = s.replace(
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">',
    `<meta name="theme-color" content="#f7f9fd">\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23315cff'/%3E%3Cpath d='M18 6l-8 11h6l-2 9 8-11h-6z' fill='%23fff'/%3E%3C/svg%3E">\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap" rel="stylesheet">`,
  );
  s = s.replace(
    ":root{color-scheme:light;--ink:#17142B;--mut:#6E6A85;--line:#E8E5F3;--soft:#F6F4FD;--p:#6D3DF2;--p2:#5A2FD6;--g:#17C3A2;--bad:#E5484D;--grad:linear-gradient(115deg,#6D3DF2 0%,#5D49EE 55%,#17C3A2 100%)}",
    ":root{color-scheme:light;--bg:#f7f9fd;--ink:#101827;--mut:#5e6b7d;--line:rgba(20,30,48,.12);--soft:#eef3fb;--p:#315cff;--p2:#7c3dff;--g:#13b8a6;--bad:#E5484D;--grad:linear-gradient(135deg,#315cff 0%,#7c3dff 100%)}",
  );
  s = s.replace(
    "body{margin:0;background:#fff;color:var(--ink);font:16px/1.55 Manrope,system-ui,-apple-system,Segoe UI,Arial,sans-serif;overflow-x:clip}",
    "html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif;overflow-x:clip;-webkit-tap-highlight-color:transparent}",
  );
  s = s.replace("background:rgba(255,255,255,.95)", "background:rgba(247,249,253,.94)");
  s = s.replace(
    "background:linear-gradient(to top,#fff 70%,rgba(255,255,255,0))",
    "background:linear-gradient(to top,#f7f9fd 70%,rgba(247,249,253,0))",
  );
  s = s.replace(
    ".logo{display:flex;gap:8px;align-items:center;font-weight:800;font-size:19px;letter-spacing:-.02em}",
    ".logo{display:flex;gap:8px;align-items:center;font-weight:800;font-size:19px;letter-spacing:-.02em;text-decoration:none;color:inherit}.x{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;border:0;background:var(--soft);flex:none;text-decoration:none;color:inherit}",
  );
  s = s.replace(
    "@media(prefers-reduced-motion:reduce){*{transition:none!important}}",
    "@media(max-width:420px){.opts.g4{grid-template-columns:1fr 1fr}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}",
  );
  s = s.replace(oldLogo, newLogo);
  for (const [from, to] of swaps) s = s.split(from).join(to);
  const logoHeader = "header(`<div class=\"logo\">${LOGO}<span>IQ<b>Brisk</b></span></div>`)";
  const logoNext = "header(`${BACK}<a class=\"logo\" href=\"/tests\">${LOGO}<span>IQ<b>Brisk</b></span></a>`)";
  if (!s.includes(logoHeader)) throw new Error("logo header missing");
  s = s.split(logoHeader).join(logoNext);
  const qHeader = "header(`<span class=\"mut\" style=\"font-weight:800;font-size:14px\">";
  if (!s.includes(qHeader)) throw new Error("question header missing");
  s = s.split(qHeader).join("header(`${BACK}<span class=\"mut\" style=\"font-weight:800;font-size:14px;flex:none\">");
  s = s.replace(
    "background:#e7eeff;border-radius:99px;padding:5px 10px;white-space:nowrap",
    "background:#e7eeff;border-radius:99px;padding:5px 10px;white-space:nowrap;flex:none",
  );
  if (s.includes("Manrope") || s.includes("#6D3DF2") || s.includes("#17C3A2")) {
    throw new Error("old brand leftovers");
  }
  return s;
}

for (const [from, to] of jobs) {
  const src = await readFile(path.join(root, from), "utf8");
  const start = src.indexOf("const T = ");
  const end = src.indexOf(";\nconst U");
  const data = JSON.parse(src.slice(start + "const T = ".length, end));
  console.log(path.basename(path.dirname(to)), "questions", data.q.length, "minutes", data.minutes ?? data.ui?.tag);
  const out = transform(src);
  const dest = path.join(root, to);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, out);
  const colors = [...new Set(out.match(/#[0-9A-Fa-f]{6}/g) ?? [])].sort();
  console.log(" colors", colors.join(" "));
}

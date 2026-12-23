import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const html = fs.readFileSync(path.join(os.tmpdir(), "iqb-cancel.html"), "utf8");
for (const needle of ["ACTION", "confirmCancellation", "acceptRetention", "cancel/actions", "$ACTION", "next-action"]) {
  console.log(needle, html.includes(needle));
}
const idx = html.indexOf("accessUntil");
console.log("accessUntil idx", idx, idx >= 0 ? html.slice(idx, idx + 180) : "");
const offerIdx = html.indexOf("monthly");
console.log("monthly snippets:");
let from = 0;
for (let i = 0; i < 5; i++) {
  const at = html.indexOf("$1.00", from);
  if (at < 0) break;
  console.log(html.slice(Math.max(0, at - 80), at + 80).replace(/\s+/g, " "));
  from = at + 5;
}

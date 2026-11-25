import fs from "node:fs";
const t = fs.readFileSync(process.argv[2], "utf8");
const s = process.argv[3];
let i = 0;
let c = 0;
console.log("count", t.split(s).length - 1);
while ((i = t.indexOf(s, i)) >= 0 && c < 4) {
  console.log(t.slice(Math.max(0, i - 160), i + 320));
  console.log("---");
  i += s.length;
  c++;
}

import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const tests = ["content/tests/quick-iq", "content/tests/spatial-thinking"];

for (const dir of tests) {
  const htmlPath = path.join(dir, "index.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  const nl = html.includes("\r\n") ? "\r\n" : "\n";
  const lines = html.split(/\r?\n/);
  const i = lines.findIndex((line) => line.startsWith("const T = "));
  if (i < 0) throw new Error("missing T in " + dir);
  const line = lines[i];
  if (!line.endsWith(";")) throw new Error("T line has no semicolon in " + dir);
  const data = JSON.parse(line.slice("const T = ".length, -1));
  const out = "window.TEST = " + JSON.stringify(data, null, 2) + ";\n";
  const contentPath = path.join(dir, "content-en.js");
  fs.writeFileSync(contentPath, out);
  const window = {};
  vm.runInNewContext(fs.readFileSync(contentPath, "utf8"), { window });
  if (JSON.stringify(window.TEST) !== JSON.stringify(data)) throw new Error("roundtrip mismatch " + dir);
  lines[i] = "const T = window.TEST;";
  const scriptAt = lines.findIndex((entry) => entry === "<script>");
  if (scriptAt < 0 || scriptAt > i) throw new Error("script tag not found " + dir);
  lines.splice(scriptAt, 0, '<script src="content-en.js"></script>');
  fs.writeFileSync(htmlPath, lines.join(nl));
  console.log(dir, "questions", data.q.length, "bytes", out.length);
}

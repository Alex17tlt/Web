import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const tests = [
  { dir: "content/tests/quick-iq", spatial: false },
  { dir: "content/tests/spatial-thinking", spatial: true },
];

function phrases(test, spatial) {
  const ui = {};
  for (const [key, value] of Object.entries(test.ui)) {
    if (key === "levels") {
      ui.levels = spatial
        ? value.map((row) => ({ label: row[1], text: row[2] }))
        : value.map((row) => row[1]);
    } else {
      ui[key] = value;
    }
  }
  const q = test.q.map((item) => {
    const out = { q: item.q, why: item.why };
    if (item.opts) out.opts = item.opts;
    return out;
  });
  return { ui, q };
}

for (const { dir, spatial } of tests) {
  const source = path.join(dir, "content-en.js");
  const window = {};
  vm.runInNewContext(fs.readFileSync(source, "utf8"), { window });
  const pack = phrases(window.TEST, spatial);
  const json = JSON.stringify(pack);
  if (json.includes("<svg") || json.includes('"optsH"')) {
    throw new Error("phrase file contains pictures in " + dir);
  }
  fs.mkdirSync(path.join(dir, "i18n"), { recursive: true });
  fs.writeFileSync(path.join(dir, "i18n/en.json"), JSON.stringify(pack, null, 2) + "\n");
  fs.copyFileSync(source, path.join(dir, "content.js"));
  console.log(dir, "questions", pack.q.length, "levels", pack.ui.levels.length);
}

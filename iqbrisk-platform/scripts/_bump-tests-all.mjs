import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "messages/library");
for (const name of fs.readdirSync(dir).filter((x) => x.endsWith(".json") && x !== "en.json")) {
  const file = path.join(dir, name);
  const raw = fs.readFileSync(file, "utf8");
  const data = JSON.parse(raw);
  const desc = data.achievements?.badges?.tests_all?.description;
  if (typeof desc !== "string" || !desc.includes("14")) {
    console.log("skip", name, desc);
    continue;
  }
  const nextDesc = desc.replace("14", "15");
  const next = raw.replace(desc, nextDesc);
  if (next === raw) {
    console.log("miss", name, desc);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(file, next, "utf8");
  console.log("updated", name, nextDesc);
}

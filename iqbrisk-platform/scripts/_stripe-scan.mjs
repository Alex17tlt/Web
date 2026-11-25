import fs from "node:fs";
const t = fs.readFileSync(process.argv[2], "utf8");
for (const s of ["this.message=", "prototype.name=", "IntegrationError", "checkout_error"]) {
  console.log(s, t.split(s).length - 1);
}
const i = t.indexOf("this.message=");
console.log(i >= 0 ? t.slice(i - 200, i + 300) : "none");

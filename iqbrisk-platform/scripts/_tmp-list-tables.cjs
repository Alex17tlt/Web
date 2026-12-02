const Database = require("better-sqlite3");
const db = new Database(process.argv[2], { readonly: true });
console.log(
  db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((row) => row.name)
    .join("\n") || "(no tables)",
);

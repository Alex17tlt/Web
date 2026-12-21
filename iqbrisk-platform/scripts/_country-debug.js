const Database = require("better-sqlite3");
const db = new Database(":memory:");

db.exec(`
  CREATE TABLE funnel_events (
    session_id text, step text, country text, flow text, created_at integer
  );
`);

// Session A: q01 has no country, later steps are US. Old logic misses the visitor.
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessAxxxx", "q01", null, "default", 1);
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessAxxxx", "analyzing", "US", "default", 2);
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessAxxxx", "email", "US", "default", 3);
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessAxxxx", "checkout", "US", "default", 4);

// Session B: q01 US, email lost country. Old logic misses the email lead.
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessBxxxx", "q01", "US", "default", 1);
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessBxxxx", "analyzing", "US", "default", 2);
db.prepare("insert into funnel_events values (?, ?, ?, ?, ?)").run("sessBxxxx", "email", null, "default", 3);

const oldRows = db
  .prepare(
    `select country, step, count(distinct session_id) as sessions
     from funnel_events where country is not null
     group by country, step`,
  )
  .all();

const events = db.prepare("select session_id, step, country from funnel_events").all();
const sessionCountry = new Map();
for (const row of events) {
  if (row.country && (row.step === "q01")) sessionCountry.set(row.session_id, row.country);
}
for (const row of events) {
  if (row.country && !sessionCountry.has(row.session_id)) sessionCountry.set(row.session_id, row.country);
}
const neu = {};
for (const row of events) {
  const country = sessionCountry.get(row.session_id);
  if (!country) continue;
  neu[country] ??= {};
  neu[country][row.step] ??= new Set();
  neu[country][row.step].add(row.session_id);
}
const neuCounts = {};
for (const [country, steps] of Object.entries(neu)) {
  neuCounts[country] = Object.fromEntries(Object.entries(steps).map(([step, set]) => [step, set.size]));
}

console.log("OLD", JSON.stringify(oldRows));
console.log("NEW", JSON.stringify(neuCounts));

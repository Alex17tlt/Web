const base = "http://localhost:3000";

function cookieHeader(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

const enter = await fetch(`${base}/dev/enter`, { redirect: "manual" });
const cookie = cookieHeader(enter);

async function get(path) {
  const res = await fetch(`${base}${path}`, { headers: { cookie } });
  return { status: res.status, text: await res.text() };
}

const testsPage = await get("/tests");
const dash = await get("/dashboard");
console.log("tests", testsPage.status, "dashboard", dash.status);
for (const name of ["Mastermind test", "Blind spots test", "Leadership style test", "Negotiation style test"]) {
  console.log("tests page", name, testsPage.text.includes(name));
  console.log("dashboard", name, dash.text.includes(name));
}
console.log("missing key", testsPage.text.includes("tests.mastermind.name"));
for (const slug of ["mastermind", "blind-spots", "leadership-style", "negotiation-style"]) {
  const html = await get(`/tests/${slug}/index.html`);
  const json = await get(`/tests/${slug}/i18n/en.json`);
  const parsed = JSON.parse(json.text);
  console.log(slug, html.status, json.status, parsed.ui.title.replace(/<[^>]+>/g, ""), html.text.includes("function loadContent()"));
}

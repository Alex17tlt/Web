const base = "http://localhost:3000";

function cookieHeader(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

const enter = await fetch(`${base}/dev/enter`, { redirect: "manual" });
const cookie = cookieHeader(enter);

async function get(path) {
  const res = await fetch(`${base}${path}`, { headers: { cookie }, redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), text: await res.text() };
}

const testsPage = await get("/tests");
const dash = await get("/dashboard");
const html = await get("/tests/mental-flexibility/index.html");
const json = await get("/tests/mental-flexibility/i18n/en.json");
const bare = await get("/tests/mental-flexibility");
console.log("tests", testsPage.status, testsPage.text.includes("Mental flexibility test"), testsPage.text.includes("Flexibility"));
console.log("dashboard", dash.status, dash.text.includes("Mental flexibility test"));
console.log("html", html.status, html.text.includes("function loadContent()"), html.text.includes("/api/activity"));
console.log("json", json.status, JSON.parse(json.text).ui.title.replace(/<[^>]+>/g, ""));
console.log("bare", bare.status, bare.location);
console.log("missing key", testsPage.text.includes("tests.mentalFlexibility"));

const base = "http://localhost:3000";

function cookieHeader(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

const enter = await fetch(`${base}/dev/enter`, { redirect: "manual" });
const cookie = cookieHeader(enter);

async function get(path) {
  const res = await fetch(`${base}${path}`, { headers: { cookie }, redirect: "manual" });
  return await res.text();
}

const tests = await get("/tests");
const dash = await get("/dashboard");
const html = await get("/tests/mental-flexibility/index.html");

function hits(label, text, needles) {
  console.log("====", label, "len", text.length);
  for (const n of needles) console.log(n, text.includes(n));
  const i = text.indexOf("mental");
  console.log("first mental idx", i);
  if (i >= 0) console.log(text.slice(Math.max(0, i - 80), i + 160).replace(/\s+/g, " "));
  const j = text.toLowerCase().indexOf("flexib");
  console.log("first flexib idx", j);
  if (j >= 0) console.log(text.slice(Math.max(0, j - 80), j + 160).replace(/\s+/g, " "));
}

hits("tests", tests, ["Mental flexibility test", "mentalFlexibility", "tests.mentalFlexibility", "Flexibility", "/tests/mental-flexibility"]);
hits("dashboard", dash, ["Mental flexibility test", "mentalFlexibility", "tests.mentalFlexibility", "Flexibility", "/tests/mental-flexibility"]);
hits("html", html, ["loadContent", "/api/activity", "backTests", "i18n/"]);

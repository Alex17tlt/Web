const base = "http://localhost:3000";

function cookieHeader(res) {
  const raw = res.headers.getSetCookie?.() ?? [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

const enter = await fetch(`${base}/dev/enter`, { redirect: "manual" });
const cookie = cookieHeader(enter);
const res = await fetch(`${base}/tests`, { headers: { cookie } });
const text = await res.text();
const i = text.indexOf('href="/tests/mental-flexibility/index.html"');
console.log(text.slice(i, i + 900));
console.log("--- negotiation ---");
const n = text.indexOf('href="/tests/negotiation-style/index.html"');
console.log(text.slice(n, n + 500));

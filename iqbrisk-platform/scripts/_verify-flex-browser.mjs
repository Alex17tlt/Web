import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9223;
const userData = fs.mkdtempSync(path.join(os.tmpdir(), "flex-chrome-"));
const child = spawn(chrome, [
  "--headless=new",
  "--disable-gpu",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userData}`,
  "--no-first-run",
  "--no-default-browser-check",
  "about:blank",
], { stdio: "ignore" });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitJson(url, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {}
    await sleep(150);
  }
  throw new Error("chrome debug port not ready");
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });
  return new Cdp(ws);
}

async function evalText(cdp, expression) {
  for (let i = 0; i < 20; i++) {
    const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (!r.exceptionDetails && r.result?.value !== undefined) return r.result.value;
    await sleep(200);
  }
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) console.log("eval error", r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
}

async function waitReady(cdp) {
  for (let i = 0; i < 40; i++) {
    const state = await evalText(cdp, "document.readyState + '|' + location.href + '|' + (document.body ? document.body.innerText.length : -1)");
    console.log("ready", state);
    if (typeof state === "string" && !state.endsWith("|-1") && !state.endsWith("|0")) {
      await sleep(500);
      return state;
    }
    await sleep(200);
  }
}

try {
  await waitJson(`http://127.0.0.1:${port}/json/version`);
  const targets = await waitJson(`http://127.0.0.1:${port}/json/list`);
  const page = targets.find((t) => t.type === "page") || targets[0];
  const cdp = await connect(page.webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");

  await cdp.send("Page.navigate", { url: "http://localhost:3000/dev/enter" });
  console.log("enter", await waitReady(cdp));

  await cdp.send("Page.navigate", { url: "http://localhost:3000/tests" });
  console.log("tests page", await waitReady(cdp));
  const testsText = await evalText(cdp, "document.body && document.body.innerText");
  const testsHref = await evalText(cdp, `!!document.querySelector('a[href="/tests/mental-flexibility/index.html"]')`);
  console.log("tests has name", testsText.includes("Mental flexibility test"));
  console.log("tests has flexibility heading", testsText.includes("Flexibility"));
  console.log("tests has card link", testsHref);
  console.log("tests missing key", testsText.includes("tests.mentalFlexibility"));

  await cdp.send("Page.navigate", { url: "http://localhost:3000/dashboard" });
  await waitReady(cdp);
  const dashText = await evalText(cdp, "document.body && document.body.innerText");
  console.log("dashboard has name", dashText.includes("Mental flexibility test"));

  await cdp.send("Page.navigate", { url: "http://localhost:3000/tests/mental-flexibility/index.html" });
  await waitReady(cdp);
  await sleep(800);
  const intro = await evalText(cdp, "document.body && document.body.innerText");
  console.log("intro title", intro.includes("How flexible is your mind?") || intro.includes("flexible"));
  console.log("intro start", intro.includes("Start the test"));
  console.log("intro back", intro.includes("Tests"));
  console.log("intro snippet", intro.replace(/\s+/g, " ").slice(0, 280));

  await evalText(cdp, `document.getElementById("go") && (document.getElementById("go").click(), true)`);
  await sleep(800);
  const section = await evalText(cdp, "document.body && document.body.innerText");
  console.log("section has sort", /Sort the cards/i.test(section));
  console.log("section snippet", section.replace(/\s+/g, " ").slice(0, 280));

  await evalText(cdp, `document.getElementById("go") && (document.getElementById("go").click(), true)`);
  await sleep(900);
  const play = await evalText(cdp, "document.body && document.body.innerText");
  const cards = await evalText(cdp, "document.querySelectorAll('.key, .cur, #cur').length");
  console.log("play cards", cards);
  console.log("play snippet", play.replace(/\s+/g, " ").slice(0, 280));
} finally {
  child.kill();
}

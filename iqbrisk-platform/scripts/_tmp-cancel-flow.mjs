import { SignJWT } from "jose";
import Database from "better-sqlite3";

const BASE = "http://localhost:3000";
const AUTH_SECRET = "dev-entry-check-secret-32chars-min";
const ACTIONS = {
  requestCancellationEmail: "001811f67ce21c2bc245af79ddce2ae02159950929",
  confirmCancellation: "40bf3c034798eb71f3953fa488ef8bb532de5109a6",
  acceptRetentionOffer: "40dd1c726b5ddc8f5cc77c806612dbcd6e53bdd92e",
};

const db = new Database("C:/Users/Alex/PycharmProjects/Web/iqbrisk-platform/data/app.db");
const user = db.prepare("select id, email, token_version from users where email = ?").get("dev@iqbrisk.local");
const sub = db.prepare("select * from subscriptions where user_id = ? order by created_at desc").get(user.id);
const original = {
  status: sub.status,
  canceled_at: sub.canceled_at,
};

function cookieHeader(setCookie) {
  return setCookie
    .map((c) => c.split(";")[0])
    .join("; ");
}

async function login() {
  const res = await fetch(`${BASE}/dev/enter`, { redirect: "manual" });
  const cookies = res.headers.getSetCookie?.() ?? [];
  if (!cookies.length) throw new Error(`dev enter failed: ${res.status}`);
  return cookieHeader(cookies);
}

async function callAction(cookie, path, actionId, args) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      Cookie: cookie,
      "Next-Action": actionId,
      Accept: "text/x-component",
      "Content-Type": "text/plain;charset=UTF-8",
    },
    body: JSON.stringify(args),
    redirect: "manual",
  });
  const text = await res.text();
  return {
    status: res.status,
    location: res.headers.get("location"),
    redirect: res.headers.get("x-action-redirect"),
    body: text.slice(0, 800),
  };
}

async function get(cookie, path) {
  const res = await fetch(`${BASE}${path}`, { headers: { Cookie: cookie }, redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), body: await res.text() };
}

function currentSub() {
  return db
    .prepare("select status, canceled_at, current_period_end from subscriptions where id = ?")
    .get(sub.id);
}

function restore() {
  db.prepare("update subscriptions set status = ?, canceled_at = ? where id = ?").run(
    original.status,
    original.canceled_at,
    sub.id,
  );
  db.prepare("delete from cancellations where user_id = ?").run(user.id);
}

try {
  const cookie = await login();
  console.log("logged in");

  const account = await get(cookie, "/account");
  console.log("account", account.status, account.body.includes("Cancel subscription"));

  const emailAction = await callAction(cookie, "/account", ACTIONS.requestCancellationEmail, []);
  console.log("requestCancellationEmail", emailAction);

  const token = await new SignJWT({ tv: user.token_version, p: "login" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("3d")
    .sign(new TextEncoder().encode(AUTH_SECRET));

  const enter = await fetch(
    `${BASE}/api/auth/enter?token=${encodeURIComponent(token)}&next=${encodeURIComponent("/account/cancel")}`,
    { redirect: "manual" },
  );
  console.log("email enter", enter.status, enter.headers.get("location"));

  const cancelPage = await get(cookie, "/account/cancel");
  console.log("cancel page", cancelPage.status, cancelPage.body.includes("Why do you want to cancel"));

  const cancelAction = await callAction(cookie, "/account/cancel", ACTIONS.confirmCancellation, [
    { reason: "too_expensive", feedback: "wiring check", offerShown: true },
  ]);
  console.log("confirmCancellation", cancelAction);
  console.log("sub after cancel", currentSub());
  console.log(
    "cancellation row",
    db.prepare("select reason, suggestion, offer_shown, offer_accepted from cancellations where user_id = ?").all(user.id),
  );

  const done = await get(cookie, "/account/cancel/done");
  console.log("done page", done.status, done.location, done.body.includes("Your subscription is canceled"));

  const cancelAgain = await get(cookie, "/account/cancel");
  console.log("cancel page after cancel", cancelAgain.status, cancelAgain.location);

  const accountAfter = await get(cookie, "/account");
  console.log(
    "account after",
    accountAfter.status,
    accountAfter.body.includes("You have access until"),
    accountAfter.body.includes("Cancel subscription"),
  );
} finally {
  restore();
  console.log("restored", currentSub(), db.prepare("select count(*) as c from cancellations where user_id = ?").get(user.id));
}

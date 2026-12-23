import Database from "better-sqlite3";

const BASE = "http://localhost:3000";
const ACTIONS = {
  acceptRetentionOffer: "40dd1c726b5ddc8f5cc77c806612dbcd6e53bdd92e",
  confirmCancellation: "40bf3c034798eb71f3953fa488ef8bb532de5109a6",
  requestCancellationEmail: "001811f67ce21c2bc245af79ddce2ae02159950929",
};

const db = new Database("C:/Users/Alex/PycharmProjects/Web/iqbrisk-platform/data/app.db");
const user = db.prepare("select id from users where email = ?").get("dev@iqbrisk.local");
const sub = db.prepare("select * from subscriptions where user_id = ? order by created_at desc").get(user.id);
const original = { status: sub.status, canceled_at: sub.canceled_at };

function cookieHeader(setCookie) {
  return setCookie.map((c) => c.split(";")[0]).join("; ");
}

async function login() {
  const res = await fetch(`${BASE}/dev/enter`, { redirect: "manual" });
  return cookieHeader(res.headers.getSetCookie?.() ?? []);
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
  return { status: res.status, redirect: res.headers.get("x-action-redirect"), body: (await res.text()).slice(0, 400) };
}

async function get(cookie, path) {
  const res = await fetch(`${BASE}${path}`, { headers: { Cookie: cookie }, redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), body: await res.text() };
}

function restore() {
  db.prepare("update subscriptions set status = ?, canceled_at = ? where id = ?").run(original.status, original.canceled_at, sub.id);
  db.prepare("delete from cancellations where user_id = ?").run(user.id);
}

try {
  const cookie = await login();

  const offer = await callAction(cookie, "/account/cancel", ACTIONS.acceptRetentionOffer, [
    { reason: "too_expensive", feedback: "keep me" },
  ]);
  console.log("acceptRetentionOffer", offer);
  console.log(
    "after offer sub",
    db.prepare("select status, canceled_at from subscriptions where id = ?").get(sub.id),
  );
  console.log(
    "after offer rows",
    db.prepare("select reason, offer_shown, offer_accepted from cancellations where user_id = ?").all(user.id),
  );

  const doneOffer = await get(cookie, "/account/cancel/done?offer=1");
  console.log("done offer", doneOffer.status, doneOffer.body.includes("Offer applied"), doneOffer.body.includes("$1.00"));

  const cancelPage = await get(cookie, "/account/cancel");
  console.log(
    "cancel page after offer",
    cancelPage.status,
    cancelPage.body.includes('"offer":null') || cancelPage.body.includes('\\"offer\\":null'),
    cancelPage.body.includes("Step 1 of 2") || cancelPage.body.includes("Step {current}"),
  );
  const offerNull = /"offer":null/.test(cancelPage.body) || cancelPage.body.includes("offer\\\":null");
  const hasOfferPrice = cancelPage.body.includes("$1.00");
  console.log("offer hidden?", { offerNull, hasOfferPrice, step2: cancelPage.body.includes("Step 1 of 2") });

  restore();

  db.prepare("update subscriptions set status = ? where id = ?").run("past_due", sub.id);
  const pastDueCancel = await callAction(cookie, "/account/cancel", ACTIONS.confirmCancellation, [
    { reason: "technical", offerShown: false },
  ]);
  console.log("past_due confirmCancellation", pastDueCancel.redirect);
  console.log("past_due after cancel", db.prepare("select status, canceled_at from subscriptions where id = ?").get(sub.id));

  // Same mapping the Stripe webhook uses today.
  const mapped = "past_due";
  db.prepare("update subscriptions set status = ?, canceled_at = ? where id = ?").run(mapped, null, sub.id);
  const doneAfterWebhook = await get(cookie, "/account/cancel/done");
  const accountAfterWebhook = await get(cookie, "/account");
  console.log("done after simulated past_due webhook", doneAfterWebhook.status, doneAfterWebhook.location);
  console.log(
    "account after simulated webhook",
    accountAfterWebhook.body.includes("Payment issue"),
    accountAfterWebhook.body.includes("Cancel subscription</button>"),
  );

  db.prepare("update subscriptions set status = ?, canceled_at = ? where id = ?").run("canceling", Date.now(), sub.id);
  const accountCanceling = await get(cookie, "/account");
  console.log("cancel button while canceling", accountCanceling.body.includes("Cancel subscription</button>"));
  const already = await callAction(cookie, "/account", ACTIONS.requestCancellationEmail, []);
  console.log("email while canceling", already.body);
} finally {
  restore();
  console.log("restored", db.prepare("select status, canceled_at from subscriptions where id = ?").get(sub.id));
}

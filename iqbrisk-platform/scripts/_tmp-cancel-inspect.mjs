import Database from "better-sqlite3";

const db = new Database("C:/Users/Alex/PycharmProjects/Web/iqbrisk-platform/data/app.db");
const user = db.prepare("select id, email, username, token_version from users where email = ?").get("dev@iqbrisk.local");
console.log("user", user);
if (user) {
  console.log(
    "subs",
    db
      .prepare(
        "select id, status, provider, provider_subscription_id, current_period_end, canceled_at, currency from subscriptions where user_id = ? order by created_at desc",
      )
      .all(user.id),
  );
  console.log(
    "cancellations",
    db
      .prepare(
        "select id, reason, offer_shown, offer_accepted, created_at from cancellations where user_id = ? order by created_at desc",
      )
      .all(user.id),
  );
}
console.log("status counts", db.prepare("select status, count(*) as c from subscriptions group by status").all());

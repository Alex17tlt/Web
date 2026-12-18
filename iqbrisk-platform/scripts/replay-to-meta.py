#!/usr/bin/env python3
"""Replay historical events from a SQLite snapshot to a Meta pixel/dataset via the Conversions API.

Events (mirrors what the live site fires, plus Lead / InitiateCheckout):
  Lead              <- leads
  InitiateCheckout  <- checkouts (all, except provider 'fake')
  StartTrial        <- fulfilled checkouts kind=subscription      (event_id = checkout id, like the live site)
  Purchase          <- fulfilled checkouts kind=report, not refunded (event_id = checkout id, like the live site)
Prepaid-card checkouts are skipped for StartTrial/Purchase, as on the live site.

Old events: Meta rejects a whole request if ANY event_time is older than 7 days.
  * <= 6.5 days old -> sent as action_source=website, real timestamp.
  * older           -> --older-mode offline (default): action_source=physical_store, real timestamp,
                       in separate batches (Meta documents ~62 days for these, but test it first!)
                       or --older-mode skip.

Safe by default: without --send nothing is sent. Progress is kept in a separate SQLite file, so
re-runs never send the same event twice. Runs with --test-event-code do not record progress.

Example:
  python scripts/replay-to-meta.py --db app_copy_from_vps.db --site-url https://example.com --token EAAB...            # dry run
  python scripts/replay-to-meta.py ... --send --test-event-code TEST123 --limit 20                                        # test
  python scripts/replay-to-meta.py ... --send                                                                             # real
"""
import argparse
import hashlib
import json
import logging
import sqlite3
import sys
import time
import urllib.error
import urllib.request
from collections import Counter

PIXEL_ID = "1167242186263492"
GRAPH = "https://graph.facebook.com/v24.0"
WEBSITE_MAX_AGE_S = int(6.5 * 86400)  # safety margin under Meta's 7-day limit
ZERO_DECIMAL = {"JPY", "KRW", "VND", "CLP", "ISK", "UGX", "XAF", "XOF", "PYG", "RWF", "VUV", "DJF", "GNF", "KMF", "XPF"}

log = logging.getLogger("replay")


def sha(value):
    value = (value or "").strip().lower()
    return hashlib.sha256(value.encode()).hexdigest() if value else None


def major(cents, currency):
    return cents if currency.upper() in ZERO_DECIMAL else cents / 100


def user_data(email, country, user_id, user_agent, website):
    ud = {}
    if sha(email):
        ud["em"] = [sha(email)]
    if sha(country):
        ud["country"] = [sha(country)]
    if sha(user_id):
        ud["external_id"] = [sha(user_id)]
    if website:
        ud["client_user_agent"] = user_agent
    return ud


def load_events(db_path):
    """Returns list of dicts: name, event_id, ts (seconds), email, country, user_id, value, currency, content_name."""
    c = sqlite3.connect(f"file:{db_path}?immutable=1", uri=True)
    c.row_factory = sqlite3.Row
    out = []
    for r in c.execute("SELECT id, email, country, created_at FROM leads"):
        out.append(dict(name="Lead", event_id=f"lead:{r['id']}", ts=r["created_at"] // 1000, email=r["email"],
                        country=r["country"], user_id=None))
    refunded = {r[0] for r in c.execute("SELECT checkout_id FROM report_purchases WHERE refunded_at IS NOT NULL")}
    for r in c.execute("SELECT * FROM checkouts WHERE provider != 'fake'"):
        base = dict(email=r["email"], country=r["country"], user_id=r["user_id"],
                    value=major(r["amount_cents"], r["currency"]), currency=r["currency"].upper())
        out.append(dict(base, name="InitiateCheckout", event_id=f"ic:{r['id']}", ts=r["created_at"] // 1000,
                        content_name="IQ trial" if r["kind"] == "subscription" else "Brain Booster Pack"))
        if r["status"] != "fulfilled" or r["card_funding"] == "prepaid":
            continue
        ts = (r["fulfilled_at"] or r["created_at"]) // 1000
        if r["kind"] == "subscription":
            out.append(dict(base, name="StartTrial", event_id=r["id"], ts=ts, content_name="IQ trial"))
        elif r["kind"] == "report" and r["id"] not in refunded:
            out.append(dict(base, name="Purchase", event_id=r["id"], ts=ts, content_name="Brain Booster Pack"))
    out.sort(key=lambda e: e["ts"])
    return out


def to_payload(e, bucket, args):
    website = bucket == "website"
    p = {
        "event_name": e["name"],
        "event_time": e["ts"],
        "event_id": e["event_id"],
        "action_source": "website" if website else "physical_store",
        "user_data": user_data(e["email"], e["country"], e["user_id"], args.user_agent, website),
    }
    if website:
        p["event_source_url"] = args.site_url
    if e["name"] != "Lead":
        p["custom_data"] = {"content_name": e["content_name"]}
        if e["name"] in ("Purchase", "StartTrial", "InitiateCheckout"):
            p["custom_data"].update(value=e["value"], currency=e["currency"])
    return p


def post(batch, args):
    body = {"data": batch, "access_token": args.token}
    if args.test_event_code:
        body["test_event_code"] = args.test_event_code
    req = urllib.request.Request(f"{GRAPH}/{PIXEL_ID}/events", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json"})
    for attempt in range(1, 5):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return True, json.loads(resp.read())
        except urllib.error.HTTPError as ex:
            text = ex.read().decode(errors="replace")
            if ex.code in (429, 500, 502, 503, 504) and attempt < 4:
                log.warning("HTTP %s, retry %d/3 in %ds", ex.code, attempt, 2 ** attempt)
                time.sleep(2 ** attempt)
                continue
            return False, text
        except (urllib.error.URLError, TimeoutError) as ex:
            if attempt < 4:
                log.warning("Network error (%s), retry %d/3 in %ds", ex, attempt, 2 ** attempt)
                time.sleep(2 ** attempt)
                continue
            return False, str(ex)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--db", required=True)
    ap.add_argument("--token", required=True, help="Conversions API access token")
    ap.add_argument("--site-url", required=True, help="event_source_url for website events, e.g. https://iqbrisk.com/")
    ap.add_argument("--send", action="store_true", help="actually send (default: dry run)")
    ap.add_argument("--older-mode", choices=["offline", "skip"], default="offline")
    ap.add_argument("--test-event-code", help="Events Manager > Test Events code; events show up there only")
    ap.add_argument("--limit", type=int, help="send at most N events (newest first), for testing")
    ap.add_argument("--batch-size", type=int, default=500)
    ap.add_argument("--progress-db", default="replay-progress.db")
    ap.add_argument("--user-agent", default="Mozilla/5.0 (compatible; history-replay)",
                    help="client_user_agent (required by Meta for website events; the real one was not stored)")
    ap.add_argument("--log-file", default="replay.log")
    args = ap.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)-7s %(message)s",
                        handlers=[logging.StreamHandler(sys.stdout), logging.FileHandler(args.log_file, encoding="utf-8")])
    log.info("Mode: %s | pixel %s | older events: %s%s", "SEND" if args.send else "DRY RUN", PIXEL_ID,
             args.older_mode, f" | TEST CODE {args.test_event_code}" if args.test_event_code else "")

    events = load_events(args.db)
    log.info("Loaded %d events from %s", len(events), args.db)

    prog = sqlite3.connect(args.progress_db)
    prog.execute("CREATE TABLE IF NOT EXISTS sent (name TEXT, event_id TEXT, sent_at INTEGER, PRIMARY KEY (name, event_id))")
    done = {(n, i) for n, i in prog.execute("SELECT name, event_id FROM sent")}

    now = time.time()
    buckets = {"website": [], "offline": []}
    stats = Counter()
    for e in events:
        key = (e["name"], e["event_id"])
        if key in done and not args.test_event_code:
            stats["already sent"] += 1
            continue
        if e["ts"] > now:
            e["ts"] = int(now)
        bucket = "website" if now - e["ts"] <= WEBSITE_MAX_AGE_S else "offline"
        if bucket == "offline" and args.older_mode == "skip":
            stats["skipped (too old)"] += 1
            continue
        buckets[bucket].append(e)
        stats[f"{e['name']} [{bucket}]"] += 1
    if args.limit:
        for b in buckets:
            buckets[b] = buckets[b][-args.limit:]
    log.info("Plan:")
    for k, v in sorted(stats.items()):
        log.info("  %-34s %d", k, v)
    total = sum(len(v) for v in buckets.values())
    if args.limit:
        log.info("  --limit %d applied per bucket -> %d events to process", args.limit, total)

    if not args.send:
        for b, evs in buckets.items():
            if evs:
                log.info("Sample %s payload:\n%s", b, json.dumps(to_payload(evs[-1], b, args), indent=2))
        log.info("DRY RUN: nothing sent. Add --send to send (use --test-event-code first).")
        return 0

    sent = failed = 0
    start = time.time()
    for bucket in ("offline", "website"):  # separate batches: one too-old event rejects its whole request
        evs = buckets[bucket]
        n_batches = (len(evs) + args.batch_size - 1) // args.batch_size
        for i in range(n_batches):
            chunk = evs[i * args.batch_size:(i + 1) * args.batch_size]
            ok, res = post([to_payload(e, bucket, args) for e in chunk], args)
            if ok:
                sent += len(chunk)
                if not args.test_event_code:
                    prog.executemany("INSERT OR IGNORE INTO sent VALUES (?,?,?)",
                                     [(e["name"], e["event_id"], int(time.time())) for e in chunk])
                    prog.commit()
                log.info("[%s] batch %d/%d OK (%d events) | total sent %d/%d | events_received=%s | ETA %ds", bucket,
                         i + 1, n_batches, len(chunk), sent, total, res.get("events_received"),
                         int((time.time() - start) / max(sent, 1) * (total - sent - failed)))
            else:
                failed += len(chunk)
                log.error("[%s] batch %d/%d FAILED (%d events): %s", bucket, i + 1, n_batches, len(chunk), res)
    log.info("DONE. sent=%d failed=%d already_sent_before=%d in %ds", sent, failed, stats["already sent"],
             int(time.time() - start))
    if failed:
        log.error("Some batches failed. Fix the cause and re-run: already-sent events are skipped.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())

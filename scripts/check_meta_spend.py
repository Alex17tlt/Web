#!/usr/bin/env python3
"""Meta (Facebook) Ads Access Token & Spend Inspector.

Tests a Meta Ads access token, inspects permissions, discovers associated
ad accounts, and gathers spend metrics across different time ranges (lifetime,
today, yesterday, last 7 days, last 30 days).

Usage:
    # 1. Pass token via command line:
    python scripts/check_meta_spend.py --token "EAABsbCS1iHg..."

    # 2. Or pass via environment variable:
    export META_ACCESS_TOKEN="EAABsbCS1iHg..."
    python scripts/check_meta_spend.py

    # 3. Or run interactively (script will prompt securely):
    python scripts/check_meta_spend.py

    # Optional flags:
    python scripts/check_meta_spend.py --account-id act_123456789
    python scripts/check_meta_spend.py --campaigns
    python scripts/check_meta_spend.py --json
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
from typing import Any, Dict, List, Optional
import urllib.parse

try:
    import requests
except ImportError:
    requests = None
    import urllib.error
    import urllib.request


GRAPH_API_VERSION = "v21.0"
BASE_GRAPH_URL = f"https://graph.facebook.com/{GRAPH_API_VERSION}"

ACCOUNT_STATUS_MAP = {
    1: "ACTIVE",
    2: "DISABLED",
    3: "UNSETTLED",
    7: "PENDING_RISK_REVIEW",
    8: "PENDING_SETTLEMENT",
    9: "IN_GRACE_PERIOD",
    100: "PENDING_CLOSURE",
    101: "CLOSED",
    201: "ANY_ACTIVE",
    202: "ANY_CLOSED",
}

ZERO_DECIMAL_CURRENCIES = {
    "BIF", "CLP", "DJF", "GNF", "HUF", "ISK", "JPY", "KMF", "KRW",
    "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"
}


def _http_get(url: str, params: Optional[Dict[str, Any]] = None, timeout: int = 30) -> Dict[str, Any]:
    """Execute GET request using requests or standard urllib."""
    if requests is not None:
        try:
            resp = requests.get(url, params=params, timeout=timeout)
            try:
                data = resp.json()
            except ValueError:
                data = {"raw_text": resp.text}
            return {"status_code": resp.status_code, "data": data, "ok": resp.ok}
        except requests.exceptions.RequestException as exc:
            return {"status_code": 0, "error": str(exc), "ok": False}
    else:
        # Fallback to urllib
        full_url = url
        if params:
            query = urllib.parse.urlencode(params)
            full_url = f"{url}?{query}" if "?" not in url else f"{url}&{query}"
        req = urllib.request.Request(full_url, headers={"User-Agent": "MetaAdsSpendInspector/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as response:
                body = response.read().decode("utf-8", errors="replace")
                return {"status_code": response.status, "data": json.loads(body), "ok": True}
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            try:
                data = json.loads(body)
            except Exception:
                data = {"raw_text": body}
            return {"status_code": exc.code, "data": data, "ok": False}
        except Exception as exc:
            return {"status_code": 0, "error": str(exc), "ok": False}


def format_currency_cents(cents_amount: Optional[Any], currency: str = "USD") -> str:
    """Format amount_spent from ad account object (which is stored in cents/basic units)."""
    if cents_amount is None:
        return f"0.00 {currency}"
    try:
        val = float(cents_amount)
    except (ValueError, TypeError):
        return f"{cents_amount} {currency}"

    if currency.upper() in ZERO_DECIMAL_CURRENCIES:
        return f"{val:,.0f} {currency}"
    return f"{val / 100:,.2f} {currency}"


def format_currency_decimal(decimal_amount: Optional[Any], currency: str = "USD") -> str:
    """Format spend from insights endpoint (which is already returned as major decimal units)."""
    if decimal_amount is None:
        return f"0.00 {currency}"
    try:
        val = float(decimal_amount)
    except (ValueError, TypeError):
        return f"{decimal_amount} {currency}"

    if currency.upper() in ZERO_DECIMAL_CURRENCIES:
        return f"{val:,.0f} {currency}"
    return f"{val:,.2f} {currency}"


class MetaAdsInspector:
    def __init__(self, access_token: str, api_version: str = GRAPH_API_VERSION):
        self.token = access_token.strip()
        self.api_version = api_version
        self.base_url = f"https://graph.facebook.com/{api_version}"

    def check_identity(self) -> Dict[str, Any]:
        """Test token validity against /me."""
        url = f"{self.base_url}/me"
        params = {
            "access_token": self.token,
            "fields": "id,name",
        }
        return _http_get(url, params=params)

    def check_permissions(self) -> Dict[str, Any]:
        """Get granted and declined permissions for this token."""
        url = f"{self.base_url}/me/permissions"
        params = {"access_token": self.token}
        return _http_get(url, params=params)

    def debug_token(self) -> Dict[str, Any]:
        """Query /debug_token if allowed."""
        url = f"{self.base_url}/debug_token"
        params = {
            "input_token": self.token,
            "access_token": self.token,
        }
        return _http_get(url, params=params)

    def get_ad_accounts(self) -> List[Dict[str, Any]]:
        """Fetch all ad accounts associated with the user/system token."""
        accounts: List[Dict[str, Any]] = []
        url = f"{self.base_url}/me/adaccounts"
        params = {
            "access_token": self.token,
            "fields": "id,account_id,name,account_status,currency,amount_spent,spend_cap,balance,timezone_name",
            "limit": 50,
        }

        while url:
            res = _http_get(url, params=params)
            if not res.get("ok"):
                return accounts

            data = res.get("data", {})
            items = data.get("data", [])
            accounts.extend(items)

            # Pagination
            paging = data.get("paging", {})
            url = paging.get("next")
            params = None  # Next URL already includes params

        return accounts

    def get_single_ad_account(self, account_id: str) -> Dict[str, Any]:
        """Fetch details of a specific ad account."""
        clean_id = account_id if account_id.startswith("act_") else f"act_{account_id}"
        url = f"{self.base_url}/{clean_id}"
        params = {
            "access_token": self.token,
            "fields": "id,account_id,name,account_status,currency,amount_spent,spend_cap,balance,timezone_name",
        }
        res = _http_get(url, params=params)
        if res.get("ok"):
            return res.get("data", {})
        return {}

    def get_account_insights(self, account_id: str, date_preset: str = "maximum") -> Optional[Dict[str, Any]]:
        """Fetch insights (spend, impressions, clicks, reach) for given date preset.

        Presets: today, yesterday, last_7d, last_30d, this_month, maximum
        """
        clean_id = account_id if account_id.startswith("act_") else f"act_{account_id}"
        url = f"{self.base_url}/{clean_id}/insights"
        params = {
            "access_token": self.token,
            "date_preset": date_preset,
            "fields": "spend,impressions,clicks,reach,cpc,cpm",
        }
        res = _http_get(url, params=params)
        if not res.get("ok"):
            return None

        data = res.get("data", {}).get("data", [])
        if data:
            return data[0]
        return None

    def get_campaigns_spend(self, account_id: str, limit: int = 15) -> List[Dict[str, Any]]:
        """Fetch top campaigns and their lifetime spend."""
        clean_id = account_id if account_id.startswith("act_") else f"act_{account_id}"
        url = f"{self.base_url}/{clean_id}/campaigns"
        params = {
            "access_token": self.token,
            "fields": "id,name,status,effective_status,insights.date_preset(maximum){spend,impressions,clicks}",
            "limit": limit,
        }
        res = _http_get(url, params=params)
        if not res.get("ok"):
            return []
        return res.get("data", {}).get("data", [])


def print_banner() -> None:
    print("=" * 70)
    print(" Meta (Facebook) Ads Token & Spend Inspector ".center(70, " "))
    print("=" * 70)


def extract_api_error(resp_dict: Dict[str, Any]) -> str:
    """Format Meta API error details."""
    data = resp_dict.get("data", {})
    if isinstance(data, dict) and "error" in data:
        err = data["error"]
        msg = err.get("message", "Unknown error")
        code = err.get("code", "N/A")
        subcode = err.get("error_subcode", "N/A")
        err_type = err.get("type", "Error")
        return f"[{err_type}] {msg} (Code: {code}, Subcode: {subcode})"
    return resp_dict.get("error") or str(data)


def inspect(token: str, specific_account: Optional[str] = None, include_campaigns: bool = False, json_output: bool = False) -> int:
    inspector = MetaAdsInspector(token)

    # 1. Identity Check
    ident_res = inspector.check_identity()
    if not ident_res.get("ok"):
        err_msg = extract_api_error(ident_res)
        if json_output:
            print(json.dumps({"valid": False, "error": err_msg}, indent=2))
        else:
            print_banner()
            print("\n❌ TOKEN VALIDATION FAILED:")
            print(f"   {err_msg}")
            print("\nCommon causes:")
            print("   - Code 190 / Subcode 463: Access token expired.")
            print("   - Code 190 / Subcode 467: Invalid token or user changed password.")
            print("   - Token was revoked or has invalid formatting.")
        return 1

    ident_data = ident_res.get("data", {})
    user_id = ident_data.get("id", "Unknown")
    user_name = ident_data.get("name", "Unknown")

    # 2. Permissions Check
    perm_res = inspector.check_permissions()
    granted_perms: List[str] = []
    declined_perms: List[str] = []
    if perm_res.get("ok"):
        perm_items = perm_res.get("data", {}).get("data", [])
        for item in perm_items:
            perm = item.get("permission")
            status = item.get("status")
            if status == "granted":
                granted_perms.append(perm)
            else:
                declined_perms.append(perm)

    # 3. Token Debug (expiry, app_id)
    debug_res = inspector.debug_token()
    debug_data = debug_res.get("data", {}).get("data", {}) if debug_res.get("ok") else {}

    # 4. Ad Accounts
    ad_accounts: List[Dict[str, Any]] = []
    if specific_account:
        single = inspector.get_single_ad_account(specific_account)
        if single:
            ad_accounts.append(single)
        else:
            if not json_output:
                print(f"\n⚠️  Could not find or access specified account: {specific_account}")
    else:
        ad_accounts = inspector.get_ad_accounts()

    # 5. Collect Spend & Insights
    report_data = {
        "valid": True,
        "identity": {"id": user_id, "name": user_name},
        "permissions": {
            "granted": granted_perms,
            "declined": declined_perms,
        },
        "token_debug": debug_data,
        "accounts": [],
    }

    date_presets = ["today", "yesterday", "last_7d", "last_30d", "maximum"]

    for acc in ad_accounts:
        acc_id = acc.get("id")
        currency = acc.get("currency", "USD")
        status_num = acc.get("account_status")
        status_str = ACCOUNT_STATUS_MAP.get(status_num, f"UNKNOWN ({status_num})")

        acc_summary: Dict[str, Any] = {
            "id": acc_id,
            "account_id": acc.get("account_id"),
            "name": acc.get("name"),
            "status": status_str,
            "currency": currency,
            "timezone": acc.get("timezone_name"),
            "amount_spent_cents": acc.get("amount_spent"),
            "amount_spent_formatted": format_currency_cents(acc.get("amount_spent"), currency),
            "spend_cap": acc.get("spend_cap"),
            "balance": acc.get("balance"),
            "insights": {},
            "campaigns": [],
        }

        # Query insights across presets
        for preset in date_presets:
            ins = inspector.get_account_insights(acc_id, date_preset=preset)
            if ins:
                acc_summary["insights"][preset] = {
                    "spend": ins.get("spend", "0.00"),
                    "spend_formatted": format_currency_decimal(ins.get("spend"), currency),
                    "impressions": ins.get("impressions", "0"),
                    "clicks": ins.get("clicks", "0"),
                    "reach": ins.get("reach", "0"),
                    "cpc": ins.get("cpc"),
                    "cpm": ins.get("cpm"),
                }
            else:
                acc_summary["insights"][preset] = {
                    "spend": "0.00",
                    "spend_formatted": format_currency_decimal("0.00", currency),
                    "impressions": "0",
                    "clicks": "0",
                    "reach": "0",
                }

        # Optional campaigns
        if include_campaigns:
            campaigns = inspector.get_campaigns_spend(acc_id)
            for c in campaigns:
                c_ins = c.get("insights", {}).get("data", [{}])[0] if c.get("insights") else {}
                acc_summary["campaigns"].append({
                    "id": c.get("id"),
                    "name": c.get("name"),
                    "status": c.get("status"),
                    "effective_status": c.get("effective_status"),
                    "lifetime_spend": format_currency_decimal(c_ins.get("spend", "0.00"), currency),
                    "impressions": c_ins.get("impressions", "0"),
                    "clicks": c_ins.get("clicks", "0"),
                })

        report_data["accounts"].append(acc_summary)

    if json_output:
        print(json.dumps(report_data, indent=2))
        return 0

    # Human-readable CLI formatting
    print_banner()
    print("\n✅ TOKEN IS VALID AND WORKING!")
    print(f"   • User / Name : {user_name}")
    print(f"   • User / App ID: {user_id}")

    if debug_data:
        app_id = debug_data.get("app_id")
        type_ = debug_data.get("type")
        expires_at = debug_data.get("expires_at", 0)
        is_valid = debug_data.get("is_valid")
        expiry_str = "Never (Never Expires)" if expires_at == 0 else f"Unix timestamp {expires_at}"
        print(f"   • Token Type  : {type_} (App ID: {app_id})")
        print(f"   • Expiration  : {expiry_str}")

    print("\n📋 Permissions:")
    has_ads_read = "ads_read" in granted_perms or "ads_management" in granted_perms
    if granted_perms:
        print(f"   • Granted: {', '.join(granted_perms)}")
    else:
        print("   • Granted: (none listed)")

    if not has_ads_read:
        print("   ⚠️  WARNING: 'ads_read' or 'ads_management' permission not detected.")
        print("      Ad account spend queries may fail or return empty lists.")

    print(f"\n📊 Ad Accounts Found: {len(report_data['accounts'])}")
    if not report_data["accounts"]:
        print("   (No ad accounts are attached to or manageable by this access token)")

    for idx, acc in enumerate(report_data["accounts"], 1):
        print("\n" + "-" * 70)
        print(f" [{idx}] Account: {acc['name']} ({acc['id']})")
        print(f"     Status   : {acc['status']}")
        print(f"     Currency : {acc['currency']}")
        print(f"     Timezone : {acc['timezone']}")
        print(f"     Lifetime Spend (Account Total): {acc['amount_spent_formatted']}")

        print("\n     Spend Breakdown (Insights):")
        insights = acc["insights"]
        for p in ["today", "yesterday", "last_7d", "last_30d", "maximum"]:
            p_data = insights.get(p, {})
            label = p.replace("_", " ").capitalize()
            spend = p_data.get("spend_formatted", "0.00")
            impr = p_data.get("impressions", "0")
            clicks = p_data.get("clicks", "0")
            print(f"       • {label:<12}: {spend:>14}  (Impressions: {impr}, Clicks: {clicks})")

        if include_campaigns and acc["campaigns"]:
            print("\n     Top Campaigns (Lifetime):")
            for camp in acc["campaigns"][:10]:
                print(f"       • [{camp['status']}] {camp['name']} - Spend: {camp['lifetime_spend']}")

    print("\n" + "=" * 70)
    print(" Inspection complete.\n")
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Inspect Meta Ads token validity and ad spend.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "-t", "--token",
        help="Meta access token. If omitted, checks META_ACCESS_TOKEN env var, then prompts.",
    )
    parser.add_argument(
        "-a", "--account-id",
        help="Optional specific ad account ID to inspect (e.g. act_123456789 or 123456789).",
    )
    parser.add_argument(
        "--campaigns",
        action="store_true",
        help="Include campaign-level spend breakdown.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Output raw JSON instead of formatted text.",
    )

    args = parser.parse_args()

    token = args.token or os.environ.get("META_ACCESS_TOKEN") or os.environ.get("FB_ACCESS_TOKEN")
    if not token:
        try:
            token = input("Enter Meta Ads Access Token: ").strip()
        except (KeyboardInterrupt, EOFError):
            print("\nAborted.")
            sys.exit(1)

    if not token:
        print("Error: No access token provided. Provide via --token, META_ACCESS_TOKEN env, or prompt.", file=sys.stderr)
        sys.exit(1)

    sys.exit(inspect(
        token=token,
        specific_account=args.account_id,
        include_campaigns=args.campaigns,
        json_output=args.json,
    ))


if __name__ == "__main__":
    main()

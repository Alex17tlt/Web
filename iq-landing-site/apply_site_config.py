#!/usr/bin/env python3
"""Copy the site into dist/ and fill brand and company tokens from site.json."""

import html
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "site.json"
DIST = ROOT / "dist"
TEXT_SUFFIXES = {".html", ".md", ".xml", ".txt"}
TOKENS = {
    "[Brand Name]": "brandName",
    "[Legal Company Name]": "legalCompanyName",
    "[Company Address]": "companyAddress",
    "[Company Registration Number]": "companyRegistrationNumber",
}


def main():
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    missing = [key for key in TOKENS.values() if not str(config.get(key, "")).strip()]
    if missing:
        raise SystemExit("Missing values in site.json: " + ", ".join(missing))

    values = {
        token: html.escape(str(config[key]), quote=True)
        for token, key in TOKENS.items()
    }

    if DIST.exists():
        shutil.rmtree(DIST)

    shutil.copytree(
        ROOT,
        DIST,
        ignore=shutil.ignore_patterns("dist", "site.json", "apply_site_config.py", "__pycache__"),
    )

    for path in DIST.rglob("*"):
        if path.is_file() and path.suffix.lower() in TEXT_SUFFIXES:
            text = path.read_text(encoding="utf-8")
            for token, value in values.items():
                text = text.replace(token, value)
            path.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()

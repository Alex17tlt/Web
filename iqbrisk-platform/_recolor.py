import re
from pathlib import Path

root = Path(r"C:\Users\Alex\PycharmProjects\Web\iqbrisk-platform")
files = [
    root / "verbal-intelligence-test" / "index.html",
    root / "visual-memory-test" / "index.html",
    root / "focus-concentration-test" / "index.html",
    root / "emotional-intelligence-test" / "index.html",
    root / "independent-mind-course" / "index.html",
    root / "independent-mind-course" / "style.css",
    root / "independent-mind-course" / "independent.css",
    root / "independent-mind-course" / "engine.js",
    root / "independent-mind-course" / "independent.js",
    root / "independent-mind-course" / "independent-en.js",
]

ROOT_TEST = (
    ":root{color-scheme:light;--bg:#f7f9fd;--ink:#101827;--mut:#5e6b7d;"
    "--line:rgba(20,30,48,.12);--soft:#eef3fb;--p:#315cff;--p2:#7c3dff;"
    "--g:#13b8a6;--bad:#E5484D;--grad:linear-gradient(135deg,#315cff 0%,#7c3dff 100%)}"
)
ROOT_COURSE = ROOT_TEST[:-1] + ";--r:16px}"

PHRASES = [
    (
        "linear-gradient(115deg,#6D3DF2 0%,#5D49EE 55%,#17C3A2 100%)",
        "linear-gradient(135deg,#315cff 0%,#7c3dff 100%)",
    ),
    (
        "linear-gradient(115deg,#6D3DF2,#17C3A2)",
        "linear-gradient(135deg,#315cff,#7c3dff)",
    ),
    (
        '<stop offset="0" stop-color="#6D3DF2"/><stop offset=".6" stop-color="#5D49EE"/><stop offset="1" stop-color="#17C3A2"/>',
        '<stop offset="0" stop-color="#315cff"/><stop offset=".6" stop-color="#7c3dff"/><stop offset="1" stop-color="#7c3dff"/>',
    ),
    (
        '<stop offset="0" stop-color="#6D3DF2"/><stop offset="1" stop-color="#17C3A2"/>',
        '<stop offset="0" stop-color="#315cff"/><stop offset="1" stop-color="#7c3dff"/>',
    ),
    ("background:rgba(255,255,255,.95)", "background:rgba(247,249,253,.94)"),
    ("background:rgba(255,255,255,.94)", "background:rgba(247,249,253,.94)"),
    (
        "linear-gradient(to top,#fff 70%,rgba(255,255,255,0))",
        "linear-gradient(to top,#f7f9fd 70%,rgba(247,249,253,0))",
    ),
    ("background:#fff;color:var(--ink)", "background:var(--bg);color:var(--ink)"),
    ('content="#ffffff"', 'content="#f7f9fd"'),
    ("%236D3DF2", "%23315cff"),
]

HEX = {
    "6D3DF2": "315cff",
    "5A2FD6": "7c3dff",
    "5D49EE": "7c3dff",
    "7B4DF5": "315cff",
    "4A2BB8": "7c3dff",
    "8F6BF5": "7c3dff",
    "9B7BFF": "7c3dff",
    "9C7BF5": "7c9cff",
    "9C8CF0": "9eb0f0",
    "F6F4FD": "eef3fb",
    "F3EEFF": "eef3fb",
    "F1ECFF": "e7eeff",
    "F8F5FF": "e7eeff",
    "FBFAFF": "eef3fb",
    "EFE9FF": "e7eeff",
    "EDE7FF": "e7eeff",
    "F1EFF7": "e8eef8",
    "EEF9F6": "e7f6f4",
    "E9FAF5": "e7f6f4",
    "E8FAF5": "e7f6f4",
    "E3F8F3": "e7f6f4",
    "E8E5F3": "e6edf8",
    "CFC4FA": "b7c6f8",
    "C5B8F7": "b7c6f8",
    "C9B8FB": "9eb0f0",
    "B8A8F5": "b7c6f8",
    "C9BCF8": "b7c6f8",
    "DCD3FB": "d5def5",
    "D3CBEE": "d5def5",
    "D9D0F7": "d5def5",
    "D9D2F2": "d5def5",
    "C9C3E0": "c5cedd",
    "E3DCFA": "d5def5",
    "ECE7FB": "e6edf8",
    "E2D9FD": "d5def5",
    "D5CDF5": "d5def5",
    "E3DBFC": "d5def5",
    "BDB2EE": "9eb0f0",
    "B6A6F2": "9eb0f0",
    "C9C4DA": "c5cedd",
    "E3DDF5": "d5def5",
    "DCD6EE": "d5def5",
    "ECE8F6": "e6edf8",
    "F4F1FB": "eef3fb",
    "E6E1FF": "e7eeff",
    "F3F7FF": "eef3fb",
    "DCE6FB": "d5def5",
    "17142B": "101827",
    "6E6A85": "5e6b7d",
    "3A3652": "5e6b7d",
    "3B3657": "5e6b7d",
    "4A4566": "5e6b7d",
    "9A96AE": "7a8797",
    "B9B4CC": "b7c0ce",
    "241B4D": "152033",
    "3A16B8": "1e3a8a",
    "2B2347": "152238",
    "2A4BB8": "315cff",
    "9C93BF": "94a3b8",
    "8C85AD": "94a3b8",
    "17C3A2": "13b8a6",
    "0FA88B": "13b8a6",
    "0F9C81": "0f766e",
    "0B7F69": "0f766e",
    "0E9E83": "0f766e",
    "25D0AE": "2dd4bf",
    "8FE0CF": "99f6e4",
    "BFEDE3": "b6ebe3",
    "7EE3CF": "5eead4",
}

HEAD = (
    '<meta name="theme-color" content="#f7f9fd">\n'
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E'
    '%3Crect width=\'32\' height=\'32\' rx=\'9\' fill=\'%23315cff\'/%3E'
    '%3Cpath d=\'M18 6l-8 11h6l-2 9 8-11h-6z\' fill=\'%23fff\'/%3E%3C/svg%3E">\n'
)

def repl_root(match):
    old = match.group(0)
    if "6D3DF2" not in old.upper() and "17142B" not in old.upper():
        return old
    if "--r:" in old:
        return ROOT_COURSE
    return ROOT_TEST

for path in files:
    text = path.read_text(encoding="utf-8")
    original = text
    text = re.sub(r":root\{[^}]+\}", repl_root, text)
    for old, new in PHRASES:
        text = text.replace(old, new)
    text = text.replace("rgba(109,61,242", "rgba(49,92,255")
    text = text.replace("rgba(23,195,162", "rgba(19,184,166")
    for old, new in HEX.items():
        text = re.sub("#" + old, "#" + new, text, flags=re.IGNORECASE)
    text = text.replace("Manrope", "Inter")
    if path.suffix == ".html" and "theme-color" not in text:
        text = re.sub(
            r'(<meta name="viewport" content="[^"]*">\n)',
            r"\1" + HEAD,
            text,
            count=1,
        )
    if text != original:
        path.write_text(text, encoding="utf-8", newline="\n")
        print("updated", path.name)
    else:
        print("unchanged", path)

print("--- remaining brand-like hexes ---")
brandish = re.compile(r"#[0-9A-Fa-f]{6}")
seen = {}
for path in files:
    for h in brandish.findall(path.read_text(encoding="utf-8")):
        seen.setdefault(h.upper(), set()).add(path.name)
for h in sorted(seen):
    print(h, ", ".join(sorted(seen[h])))

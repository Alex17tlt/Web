#!/usr/bin/env bash
set -euo pipefail

SITE_DIR="${1:-iq-landing-site}"

mkdir -p "$SITE_DIR/assets/css"
mkdir -p "$SITE_DIR/assets/js"
mkdir -p "$SITE_DIR/pricing"
mkdir -p "$SITE_DIR/privacy-policy"
mkdir -p "$SITE_DIR/terms-of-use"
mkdir -p "$SITE_DIR/cookie-policy"
mkdir -p "$SITE_DIR/refund-policy"

cat > "$SITE_DIR/assets/css/styles.css" <<'EOF'
:root {
  color-scheme: light;
  --bg: #f7f9fd;
  --surface: #ffffff;
  --surface-2: #eef3fb;
  --surface-3: #e6edf8;
  --text: #101827;
  --muted: #5e6b7d;
  --muted-2: #7a8797;
  --line: rgba(20, 30, 48, 0.12);
  --primary: #315cff;
  --primary-2: #7c3dff;
  --primary-soft: rgba(49, 92, 255, 0.12);
  --accent: #13b8a6;
  --warning: #ffb020;
  --danger: #e5484d;
  --shadow: 0 24px 80px rgba(16, 24, 39, 0.12);
  --shadow-soft: 0 14px 40px rgba(16, 24, 39, 0.08);
  --radius-lg: 28px;
  --radius-md: 20px;
  --radius-sm: 14px;
  --container: 1160px;
  --header-height: 76px;
}

html[data-theme="dark"] {
  color-scheme: dark;
  --bg: #080d18;
  --surface: #0f1728;
  --surface-2: #141f34;
  --surface-3: #1c2940;
  --text: #f4f7fb;
  --muted: #a8b3c4;
  --muted-2: #7f8da3;
  --line: rgba(235, 241, 255, 0.14);
  --primary: #7d9aff;
  --primary-2: #a17cff;
  --primary-soft: rgba(125, 154, 255, 0.15);
  --accent: #3ce0cc;
  --shadow: 0 24px 80px rgba(0, 0, 0, 0.35);
  --shadow-soft: 0 14px 40px rgba(0, 0, 0, 0.24);
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
  background:
    radial-gradient(circle at 10% 0%, rgba(49, 92, 255, 0.12), transparent 28rem),
    radial-gradient(circle at 90% 12%, rgba(124, 61, 255, 0.12), transparent 32rem),
    var(--bg);
  color: var(--text);
  line-height: 1.6;
}

a {
  color: inherit;
  text-decoration: none;
}

img,
svg {
  max-width: 100%;
}

button,
input,
textarea,
select {
  font: inherit;
}

.container {
  width: min(100% - 40px, var(--container));
  margin-inline: auto;
}

.skip-link {
  position: absolute;
  top: -100px;
  left: 24px;
  z-index: 999;
  padding: 10px 14px;
  border-radius: 999px;
  background: var(--text);
  color: var(--bg);
}

.skip-link:focus {
  top: 18px;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  backdrop-filter: blur(18px);
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  border-bottom: 1px solid var(--line);
}

.header-inner {
  min-height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.brand-mark {
  width: 38px;
  height: 38px;
  display: inline-grid;
  place-items: center;
  border-radius: 13px;
  background:
    radial-gradient(circle at 30% 25%, rgba(255, 255, 255, 0.9), transparent 18%),
    linear-gradient(135deg, var(--primary), var(--primary-2));
  color: white;
  box-shadow: 0 12px 26px rgba(49, 92, 255, 0.32);
  font-weight: 900;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-links a {
  color: var(--muted);
  padding: 10px 12px;
  border-radius: 999px;
  font-size: 0.95rem;
  font-weight: 650;
}

.nav-links a:hover,
.nav-links a:focus-visible {
  background: var(--surface-2);
  color: var(--text);
  outline: none;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-toggle {
  display: none;
}

.theme-toggle,
.icon-button {
  width: 42px;
  height: 42px;
  display: inline-grid;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text);
  cursor: pointer;
}

.theme-toggle:hover,
.icon-button:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-soft);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 48px;
  padding: 0 20px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-weight: 800;
  letter-spacing: -0.01em;
  cursor: pointer;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease,
    background 160ms ease;
}

.btn:hover {
  transform: translateY(-2px);
}

.btn-primary {
  color: #ffffff;
  background: linear-gradient(135deg, var(--primary), var(--primary-2));
  box-shadow: 0 16px 36px rgba(49, 92, 255, 0.25);
}

.btn-secondary {
  background: var(--surface);
  color: var(--text);
  border-color: var(--line);
}

.btn-ghost {
  color: var(--text);
  background: var(--surface-2);
}

.btn-small {
  min-height: 40px;
  padding-inline: 15px;
  font-size: 0.92rem;
}

.hero {
  padding: 74px 0 56px;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(360px, 0.95fr);
  gap: 48px;
  align-items: center;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 16px;
  padding: 8px 12px;
  border-radius: 999px;
  color: var(--primary);
  background: var(--primary-soft);
  font-size: 0.86rem;
  font-weight: 850;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.eyebrow::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--accent);
  box-shadow: 0 0 0 6px color-mix(in srgb, var(--accent) 18%, transparent);
}

h1,
h2,
h3 {
  margin: 0;
  line-height: 1.05;
  letter-spacing: -0.045em;
}

h1 {
  max-width: 760px;
  font-size: clamp(3rem, 7vw, 6.25rem);
}

h2 {
  font-size: clamp(2.1rem, 4vw, 4rem);
}

h3 {
  font-size: 1.28rem;
}

.lead {
  max-width: 690px;
  margin: 22px 0 0;
  color: var(--muted);
  font-size: clamp(1.05rem, 1.55vw, 1.28rem);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

.microcopy {
  margin: 16px 0 0;
  color: var(--muted-2);
  font-size: 0.95rem;
}

.hero-panel {
  position: relative;
  border: 1px solid var(--line);
  border-radius: 36px;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--surface) 92%, transparent), var(--surface)),
    radial-gradient(circle at 20% 15%, rgba(49, 92, 255, 0.2), transparent 14rem);
  box-shadow: var(--shadow);
  overflow: hidden;
}

.hero-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    linear-gradient(120deg, transparent 0%, rgba(255, 255, 255, 0.18) 18%, transparent 36%);
  transform: translateX(-45%);
  pointer-events: none;
}

.panel-top {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 22px 0;
}

.window-dots {
  display: flex;
  gap: 7px;
}

.window-dots span {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: var(--surface-3);
}

.window-dots span:nth-child(1) {
  background: #ff6b6b;
}

.window-dots span:nth-child(2) {
  background: #ffd166;
}

.window-dots span:nth-child(3) {
  background: #26d99b;
}

.status-pill {
  padding: 7px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  font-size: 0.82rem;
  font-weight: 750;
}

.score-card {
  margin: 22px;
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: 30px;
  background: color-mix(in srgb, var(--surface) 84%, transparent);
}

.score-row {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 22px;
  align-items: center;
}

.score-ring {
  width: 154px;
  height: 154px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background:
    radial-gradient(circle at center, var(--surface) 0 55%, transparent 57%),
    conic-gradient(var(--primary) 0 73%, var(--surface-3) 73% 100%);
  box-shadow: inset 0 0 0 1px var(--line);
}

.score-ring strong {
  display: block;
  font-size: 2.65rem;
  line-height: 1;
  letter-spacing: -0.06em;
}

.score-ring span {
  display: block;
  margin-top: 4px;
  color: var(--muted);
  font-size: 0.78rem;
  font-weight: 750;
  text-align: center;
}

.panel-kicker {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 0.88rem;
  font-weight: 750;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.panel-title {
  margin: 0;
  font-size: 1.65rem;
  font-weight: 850;
  letter-spacing: -0.04em;
  line-height: 1.1;
}

.panel-text {
  margin: 10px 0 0;
  color: var(--muted);
}

.domain-list {
  display: grid;
  gap: 13px;
  margin-top: 24px;
}

.domain {
  display: grid;
  grid-template-columns: 118px 1fr 42px;
  align-items: center;
  gap: 10px;
  font-size: 0.93rem;
  font-weight: 750;
}

.track {
  height: 10px;
  border-radius: 999px;
  background: var(--surface-3);
  overflow: hidden;
}

.fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--primary), var(--accent));
}

.panel-footer {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--line);
}

.panel-metric {
  padding: 18px 20px 20px;
}

.panel-metric strong {
  display: block;
  font-size: 1.35rem;
  letter-spacing: -0.04em;
}

.panel-metric span {
  display: block;
  color: var(--muted);
  font-size: 0.82rem;
}

.stats-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-top: 22px;
}

.stat {
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--surface) 86%, transparent);
}

.stat strong {
  display: block;
  font-size: 1.42rem;
  letter-spacing: -0.04em;
}

.stat span {
  display: block;
  margin-top: 3px;
  color: var(--muted);
  font-size: 0.92rem;
}

.section {
  padding: 72px 0;
}

.section-tight {
  padding: 48px 0;
}

.section-header {
  max-width: 770px;
  margin-bottom: 32px;
}

.section-header.center {
  margin-inline: auto;
  text-align: center;
}

.section-header p {
  margin: 16px 0 0;
  color: var(--muted);
  font-size: 1.08rem;
}

.grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}

.grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}

.card {
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--surface) 90%, transparent);
  box-shadow: var(--shadow-soft);
}

.card-pad {
  padding: 26px;
}

.card p {
  margin: 12px 0 0;
  color: var(--muted);
}

.icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
  border-radius: 16px;
  color: var(--primary);
  background: var(--primary-soft);
  font-weight: 900;
}

.number {
  display: inline-grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin-bottom: 20px;
  border-radius: 999px;
  color: #ffffff;
  background: linear-gradient(135deg, var(--primary), var(--primary-2));
  font-weight: 900;
}

.split {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  gap: 36px;
  align-items: center;
}

.feature-panel {
  padding: 30px;
  border: 1px solid var(--line);
  border-radius: 34px;
  background:
    radial-gradient(circle at 15% 0%, rgba(49, 92, 255, 0.14), transparent 22rem),
    var(--surface);
  box-shadow: var(--shadow);
}

.feature-list {
  display: grid;
  gap: 14px;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}

.feature-list li {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  color: var(--muted);
}

.feature-list li::before {
  content: "✓";
  flex: 0 0 auto;
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 18%, transparent);
  color: var(--accent);
  font-weight: 900;
}

.timeline {
  display: grid;
  gap: 16px;
}

.timeline-item {
  display: grid;
  grid-template-columns: 58px 1fr;
  gap: 16px;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
}

.timeline-badge {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 18px;
  background: var(--surface-2);
  color: var(--primary);
  font-weight: 900;
}

.testimonial {
  min-height: 100%;
}

.testimonial blockquote {
  margin: 0;
  color: var(--text);
  font-size: 1.05rem;
}

.testimonial footer {
  margin-top: 18px;
  color: var(--muted);
  font-weight: 750;
}

.pricing-card {
  position: relative;
  overflow: hidden;
}

.pricing-card.highlight {
  border-color: color-mix(in srgb, var(--primary) 38%, var(--line));
}

.pricing-badge {
  display: inline-flex;
  margin-bottom: 16px;
  padding: 7px 11px;
  border-radius: 999px;
  color: var(--primary);
  background: var(--primary-soft);
  font-size: 0.82rem;
  font-weight: 850;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.price {
  margin: 18px 0 6px;
  font-size: 3.2rem;
  font-weight: 900;
  letter-spacing: -0.06em;
}

.price span {
  color: var(--muted);
  font-size: 1rem;
  font-weight: 750;
  letter-spacing: 0;
}

.faq {
  display: grid;
  gap: 12px;
}

.faq details {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
  box-shadow: var(--shadow-soft);
}

.faq summary {
  cursor: pointer;
  padding: 20px 22px;
  font-weight: 850;
  letter-spacing: -0.02em;
}

.faq details p {
  margin: 0;
  padding: 0 22px 22px;
  color: var(--muted);
}

.cta-band {
  overflow: hidden;
  position: relative;
  padding: 42px;
  border: 1px solid var(--line);
  border-radius: 38px;
  background:
    radial-gradient(circle at 18% 20%, rgba(60, 224, 204, 0.16), transparent 20rem),
    linear-gradient(135deg, color-mix(in srgb, var(--surface) 86%, transparent), var(--surface-2));
  box-shadow: var(--shadow);
}

.cta-band h2 {
  max-width: 800px;
}

.cta-band p {
  max-width: 680px;
  margin: 16px 0 0;
  color: var(--muted);
}

.cta-band .hero-actions {
  margin-top: 26px;
}

.site-footer {
  margin-top: 54px;
  padding: 56px 0 34px;
  border-top: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 54%, transparent);
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.4fr repeat(4, 1fr);
  gap: 28px;
}

.footer-brand p,
.footer-meta {
  color: var(--muted);
}

.footer-col h3 {
  margin-bottom: 14px;
  font-size: 0.98rem;
  letter-spacing: -0.01em;
}

.footer-col ul {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.footer-col a {
  color: var(--muted);
}

.footer-col a:hover {
  color: var(--text);
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  margin-top: 42px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
  color: var(--muted-2);
  font-size: 0.92rem;
}

.page-hero {
  padding: 68px 0 32px;
}

.page-hero .lead {
  max-width: 820px;
}

.legal-wrap {
  display: grid;
  grid-template-columns: 270px 1fr;
  gap: 32px;
  align-items: start;
  padding: 24px 0 74px;
}

.legal-toc {
  position: sticky;
  top: calc(var(--header-height) + 18px);
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface);
}

.legal-toc strong {
  display: block;
  margin-bottom: 10px;
}

.legal-toc a {
  display: block;
  padding: 8px 0;
  color: var(--muted);
  font-size: 0.94rem;
}

.legal-content {
  padding: 34px;
  border: 1px solid var(--line);
  border-radius: 32px;
  background: var(--surface);
  box-shadow: var(--shadow-soft);
}

.legal-content h2 {
  margin-top: 34px;
  font-size: 1.65rem;
  letter-spacing: -0.03em;
}

.legal-content h2:first-child {
  margin-top: 0;
}

.legal-content p,
.legal-content li {
  color: var(--muted);
}

.legal-content a {
  color: var(--primary);
  font-weight: 750;
}

.legal-content ul {
  padding-left: 22px;
}

.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 650px;
}

th,
td {
  padding: 15px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
}

th {
  background: var(--surface-2);
  color: var(--text);
}

td {
  color: var(--muted);
}

.cookie-banner {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 80;
  width: min(440px, calc(100vw - 36px));
  display: none;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 22px;
  background: var(--surface);
  box-shadow: var(--shadow);
}

.cookie-banner.is-visible {
  display: block;
}

.cookie-banner p {
  margin: 8px 0 14px;
  color: var(--muted);
  font-size: 0.95rem;
}

.cookie-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.notice {
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  color: var(--muted);
}

@media (max-width: 980px) {
  .header-inner {
    flex-wrap: wrap;
  }

  .nav-toggle {
    display: inline-flex;
    min-height: 40px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface);
    color: var(--text);
    padding: 0 14px;
    font-weight: 800;
  }

  .nav-links {
    order: 10;
    width: 100%;
    display: none;
    flex-direction: column;
    align-items: stretch;
    padding: 10px 0 16px;
  }

  .nav-links.is-open {
    display: flex;
  }

  .nav-links a {
    border-radius: 14px;
  }

  .hero-grid,
  .split,
  .legal-wrap {
    grid-template-columns: 1fr;
  }

  .hero-panel {
    max-width: 650px;
  }

  .stats-strip,
  .grid-4 {
    grid-template-columns: repeat(2, 1fr);
  }

  .grid-3,
  .footer-grid {
    grid-template-columns: 1fr 1fr;
  }

  .legal-toc {
    position: static;
  }
}

@media (max-width: 640px) {
  .container {
    width: min(100% - 28px, var(--container));
  }

  .header-actions .btn {
    display: none;
  }

  .hero {
    padding-top: 42px;
  }

  .score-row,
  .panel-footer,
  .stats-strip,
  .grid-3,
  .grid-4,
  .footer-grid {
    grid-template-columns: 1fr;
  }

  .score-ring {
    margin-inline: auto;
  }

  .domain {
    grid-template-columns: 94px 1fr 36px;
  }

  .cta-band,
  .legal-content {
    padding: 24px;
    border-radius: 26px;
  }

  .footer-bottom {
    flex-direction: column;
  }
}
EOF

cat > "$SITE_DIR/assets/js/main.js" <<'EOF'
(function () {
  const root = document.documentElement;
  const storedTheme = localStorage.getItem("theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
    document.querySelectorAll(".theme-toggle").forEach((button) => {
      button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
      button.textContent = theme === "dark" ? "☀" : "☾";
    });
  }

  setTheme(storedTheme || (prefersDark ? "dark" : "light"));

  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const current = root.getAttribute("data-theme") || "light";
      setTheme(current === "dark" ? "light" : "dark");
    });
  });

  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector("#site-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const banner = document.querySelector(".cookie-banner");
  const accept = document.querySelector("[data-cookie-accept]");
  const dismiss = document.querySelector("[data-cookie-dismiss]");

  if (banner && localStorage.getItem("cookieNoticeAcknowledged") !== "yes") {
    banner.classList.add("is-visible");
  }

  function closeCookieBanner() {
    localStorage.setItem("cookieNoticeAcknowledged", "yes");
    if (banner) banner.classList.remove("is-visible");
  }

  if (accept) accept.addEventListener("click", closeCookieBanner);
  if (dismiss) dismiss.addEventListener("click", closeCookieBanner);
})();
EOF

cat > "$SITE_DIR/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>[Brand Name] | IQ Test, Cognitive Profile & Learning Materials</title>
  <meta name="description" content="Take a focused IQ-style assessment, receive a clear cognitive profile, and continue with guided self-learning materials.">
  <meta name="robots" content="index,follow">
  <meta property="og:title" content="[Brand Name] | Map your cognitive strengths">
  <meta property="og:description" content="A research-informed IQ-style assessment with a practical cognitive profile and self-learning materials.">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://[domain-placeholder]/">
  <link rel="canonical" href="https://[domain-placeholder]/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="[Brand Name] home">
        <span class="brand-mark">B</span>
        <span>[Brand Name]</span>
      </a>

      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>

      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>

      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <p class="eyebrow">IQ test plus cognitive profile</p>
          <h1>Understand how your mind performs across key cognitive skills.</h1>
          <p class="lead">
            [Brand Name] combines a focused IQ-style assessment with a clear profile of your reasoning,
            memory, attention, speed, and cognitive flexibility. After payment, members can access guided
            self-learning materials designed to support consistent improvement habits.
          </p>

          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Get your cognitive profile</a>
            <a class="btn btn-secondary" href="/pricing/">See monthly plan</a>
          </div>

          <p class="microcopy">
            Research-informed tasks. Practical insights. Built for education and self-understanding, not medical diagnosis.
          </p>
        </div>

        <aside class="hero-panel" aria-label="Example cognitive profile preview">
          <div class="panel-top">
            <div class="window-dots" aria-hidden="true"><span></span><span></span><span></span></div>
            <span class="status-pill">Profile preview</span>
          </div>

          <div class="score-card">
            <div class="score-row">
              <div class="score-ring" aria-label="Example score visualization">
                <div>
                  <strong>128</strong>
                  <span>IQ-style<br>score</span>
                </div>
              </div>
              <div>
                <p class="panel-kicker">Cognitive map</p>
                <p class="panel-title">A broader view than a single number.</p>
                <p class="panel-text">
                  See how different skill areas contribute to your overall result and where your strongest patterns appear.
                </p>
              </div>
            </div>

            <div class="domain-list">
              <div class="domain">
                <span>Reasoning</span>
                <div class="track"><div class="fill" style="width: 86%"></div></div>
                <span>86</span>
              </div>
              <div class="domain">
                <span>Memory</span>
                <div class="track"><div class="fill" style="width: 78%"></div></div>
                <span>78</span>
              </div>
              <div class="domain">
                <span>Attention</span>
                <div class="track"><div class="fill" style="width: 72%"></div></div>
                <span>72</span>
              </div>
              <div class="domain">
                <span>Speed</span>
                <div class="track"><div class="fill" style="width: 81%"></div></div>
                <span>81</span>
              </div>
            </div>
          </div>

          <div class="panel-footer">
            <div class="panel-metric">
              <strong>15 min</strong>
              <span>Typical completion</span>
            </div>
            <div class="panel-metric">
              <strong>5 areas</strong>
              <span>Skill breakdown</span>
            </div>
            <div class="panel-metric">
              <strong>Monthly</strong>
              <span>Member access</span>
            </div>
          </div>
        </aside>
      </div>

      <div class="container stats-strip" aria-label="Product highlights">
        <div class="stat">
          <strong>Focused</strong>
          <span>Short assessment flow</span>
        </div>
        <div class="stat">
          <strong>Clear</strong>
          <span>Score plus domain profile</span>
        </div>
        <div class="stat">
          <strong>Guided</strong>
          <span>Self-learning materials</span>
        </div>
        <div class="stat">
          <strong>Flexible</strong>
          <span>Monthly subscription</span>
        </div>
      </div>
    </section>

    <section class="section" id="platform">
      <div class="container">
        <div class="section-header">
          <p class="eyebrow">Why [Brand Name]</p>
          <h2>A cleaner way to explore cognitive performance.</h2>
          <p>
            Many online tests stop at a single score. [Brand Name] is designed to make the result easier
            to understand by showing how you perform across several cognitive dimensions.
          </p>
        </div>

        <div class="grid-3">
          <article class="card card-pad">
            <div class="icon">◎</div>
            <h3>IQ-style result</h3>
            <p>Receive a simple, readable score summary with context that helps you interpret the result responsibly.</p>
          </article>

          <article class="card card-pad">
            <div class="icon">▦</div>
            <h3>Skill breakdown</h3>
            <p>Explore your profile across reasoning, memory, attention, speed, and flexibility instead of relying on one number.</p>
          </article>

          <article class="card card-pad">
            <div class="icon">↗</div>
            <h3>Learning path</h3>
            <p>Members can access concise self-learning materials for building stronger cognitive habits over time.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="measure">
      <div class="container">
        <div class="section-header center">
          <p class="eyebrow">What we measure</p>
          <h2>Five dimensions that shape how you think.</h2>
          <p>
            The assessment uses varied task types to give a more rounded picture of cognitive performance.
          </p>
        </div>

        <div class="grid-4">
          <article class="card card-pad">
            <span class="number">01</span>
            <h3>Reasoning</h3>
            <p>Pattern recognition, abstract logic, rule discovery, and problem-solving under light time pressure.</p>
          </article>

          <article class="card card-pad">
            <span class="number">02</span>
            <h3>Memory</h3>
            <p>Working memory, short-term recall, and the ability to hold and manipulate information.</p>
          </article>

          <article class="card card-pad">
            <span class="number">03</span>
            <h3>Attention</h3>
            <p>Sustained focus, selective attention, concentration control, and mental endurance.</p>
          </article>

          <article class="card card-pad">
            <span class="number">04</span>
            <h3>Speed</h3>
            <p>How quickly you process information and convert it into accurate choices.</p>
          </article>
        </div>

        <div class="grid-3" style="margin-top:18px">
          <article class="card card-pad">
            <span class="number">05</span>
            <h3>Flexibility</h3>
            <p>Adapting to new rules, switching between task types, and changing strategy when needed.</p>
          </article>

          <article class="card card-pad">
            <span class="number">06</span>
            <h3>Consistency</h3>
            <p>How stable your responses are across the assessment and where performance varies most.</p>
          </article>

          <article class="card card-pad">
            <span class="number">07</span>
            <h3>Practical context</h3>
            <p>Plain-language explanations to help users understand what their profile may suggest.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="profile">
      <div class="container split">
        <div>
          <p class="eyebrow">Cognitive profile</p>
          <h2>More useful than a score alone.</h2>
          <p class="lead">
            Your profile is designed to summarize performance patterns in a way that is easy to read,
            compare, and revisit. It helps users see where they naturally perform strongly and where
            additional practice may be useful.
          </p>

          <ul class="feature-list">
            <li>IQ-style score summary with plain-language interpretation.</li>
            <li>Domain-by-domain skill breakdown for clearer self-understanding.</li>
            <li>Strengths and possible development areas based on assessment performance.</li>
            <li>Member access to learning materials after payment.</li>
          </ul>
        </div>

        <div class="feature-panel">
          <p class="panel-kicker">Example profile sections</p>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-badge">A</div>
              <div>
                <h3>Score overview</h3>
                <p>Review your overall result, completion summary, and assessment context.</p>
              </div>
            </div>

            <div class="timeline-item">
              <div class="timeline-badge">B</div>
              <div>
                <h3>Skill map</h3>
                <p>See how different cognitive areas contributed to your final profile.</p>
              </div>
            </div>

            <div class="timeline-item">
              <div class="timeline-badge">C</div>
              <div>
                <h3>Learning suggestions</h3>
                <p>Access practical materials that help you build better study and thinking habits.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="learning">
      <div class="container">
        <div class="section-header">
          <p class="eyebrow">Self-learning materials</p>
          <h2>Keep going after the assessment.</h2>
          <p>
            The paid membership can include structured educational materials focused on cognitive habits,
            attention, memory strategies, reasoning practice, and better learning routines.
          </p>
        </div>

        <div class="grid-3">
          <article class="card card-pad">
            <div class="icon">M</div>
            <h3>Memory strategies</h3>
            <p>Short guides on recall, chunking, spaced practice, and reducing cognitive overload.</p>
          </article>

          <article class="card card-pad">
            <div class="icon">F</div>
            <h3>Focus routines</h3>
            <p>Practical lessons for managing distractions, building deep-work sessions, and sustaining attention.</p>
          </article>

          <article class="card card-pad">
            <div class="icon">L</div>
            <h3>Logic practice</h3>
            <p>Pattern, reasoning, and problem-solving materials intended for consistent, lightweight practice.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="how">
      <div class="container">
        <div class="section-header center">
          <p class="eyebrow">How it works</p>
          <h2>Three steps from curiosity to clarity.</h2>
        </div>

        <div class="grid-3">
          <article class="card card-pad">
            <span class="number">1</span>
            <h3>Take the assessment</h3>
            <p>Complete a focused set of tasks designed to capture multiple cognitive dimensions.</p>
          </article>

          <article class="card card-pad">
            <span class="number">2</span>
            <h3>Unlock your profile</h3>
            <p>After payment, access your IQ-style score, skill breakdown, and clear interpretation.</p>
          </article>

          <article class="card card-pad">
            <span class="number">3</span>
            <h3>Continue learning</h3>
            <p>Use member materials to explore cognitive strategies and build a more consistent practice routine.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="grid-3">
          <article class="card card-pad testimonial">
            <blockquote>
              “I want more than a number. I want to know which types of thinking come naturally to me and what to practice next.”
            </blockquote>
            <footer>For self-learners</footer>
          </article>

          <article class="card card-pad testimonial">
            <blockquote>
              “A short test with a clean profile is much easier to use than a long report full of technical language.”
            </blockquote>
            <footer>For curious professionals</footer>
          </article>

          <article class="card card-pad testimonial">
            <blockquote>
              “The useful part is having a structured place to continue learning after the assessment is finished.”
            </blockquote>
            <footer>For habit builders</footer>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="pricing-preview">
      <div class="container split">
        <div>
          <p class="eyebrow">Monthly access</p>
          <h2>Simple subscription for your profile and materials.</h2>
          <p class="lead">
            Use a monthly plan to unlock your cognitive profile and access self-learning materials.
            Stripe will be used as the payment provider once checkout is connected.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Start assessment</a>
            <a class="btn btn-secondary" href="/pricing/">View pricing details</a>
          </div>
        </div>

        <article class="card card-pad pricing-card highlight">
          <span class="pricing-badge">Monthly plan</span>
          <h3>[Plan Name]</h3>
          <p>Assessment result, cognitive profile, and member learning library.</p>
          <div class="price">[€X.XX] <span>/ month</span></div>
          <ul class="feature-list">
            <li>IQ-style score summary.</li>
            <li>Multi-domain cognitive profile.</li>
            <li>Access to self-learning materials.</li>
            <li>Monthly renewal until canceled.</li>
          </ul>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Checkout placeholder</a>
          </div>
        </article>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="container">
        <div class="section-header center">
          <p class="eyebrow">Questions</p>
          <h2>Frequently asked.</h2>
        </div>

        <div class="faq">
          <details>
            <summary>Is [Brand Name] a medical or clinical test?</summary>
            <p>No. [Brand Name] is intended for educational and self-understanding purposes only. It is not a medical, psychological, employment, academic-admission, or diagnostic assessment.</p>
          </details>

          <details>
            <summary>How long does the assessment take?</summary>
            <p>The intended experience is a focused assessment that most users can complete in about fifteen minutes, depending on the final task design.</p>
          </details>

          <details>
            <summary>What do I get after payment?</summary>
            <p>The planned paid experience includes an IQ-style score summary, a cognitive profile across key domains, and access to self-learning materials while your subscription is active.</p>
          </details>

          <details>
            <summary>Is this scientifically proven?</summary>
            <p>We use safer wording: research-informed. The product is designed around principles from cognitive assessment and learning science, but it should not be treated as a certified clinical instrument.</p>
          </details>

          <details>
            <summary>Can I cancel my subscription?</summary>
            <p>Yes. The intended plan is a monthly subscription that can be canceled. Access and renewal details should be finalized before launch and reflected in the Terms and checkout flow.</p>
          </details>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="cta-band">
          <p class="eyebrow">Ready when you are</p>
          <h2>Take the assessment and unlock a clearer view of your mind.</h2>
          <p>
            Start with a focused test, receive your cognitive profile, and use member materials to keep learning.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Get started</a>
            <a class="btn btn-secondary" href="/pricing/">See pricing</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand" href="/">
          <span class="brand-mark">B</span>
          <span>[Brand Name]</span>
        </a>
        <p>
          A research-informed platform for IQ-style assessment, cognitive profiling, and guided self-learning materials.
        </p>
        <p class="footer-meta">
          [Legal Company Name]<br>
          [Company Address]<br>
          [Company Registration Number]<br>
          <a href="mailto:[support-email]">[support-email]</a>
        </p>
      </div>

      <div class="footer-col">
        <h3>Platform</h3>
        <ul>
          <li><a href="/#platform">Overview</a></li>
          <li><a href="/#profile">Cognitive Profile</a></li>
          <li><a href="/#learning">Learning Materials</a></li>
          <li><a href="/#how">How it works</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h3>Plans</h3>
        <ul>
          <li><a href="/pricing/">Pricing</a></li>
          <li><a href="/terms-of-use/">Subscription terms</a></li>
          <li><a href="/refund-policy/">Refund policy</a></li>
          <li><a href="#">Cancel subscription</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h3>Support</h3>
        <ul>
          <li><a href="/#faq">FAQ</a></li>
          <li><a href="mailto:[support-email]">Contact</a></li>
          <li><a href="mailto:[privacy-email]">Privacy request</a></li>
          <li><a href="#">Delete account</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h3>Legal</h3>
        <ul>
          <li><a href="/privacy-policy/">Privacy Policy</a></li>
          <li><a href="/terms-of-use/">Terms of Use</a></li>
          <li><a href="/cookie-policy/">Cookie Policy</a></li>
          <li><a href="/refund-policy/">Refund Policy</a></li>
        </ul>
      </div>
    </div>

    <div class="container footer-bottom">
      <span>© 2026 [Legal Company Name]. All rights reserved.</span>
      <span>Built for clear minds.</span>
    </div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>
      We currently use only essential local storage for preferences such as theme and this notice.
      If analytics or advertising cookies are added later, this policy and consent flow should be updated.
    </p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/pricing/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Pricing | [Brand Name]</title>
  <meta name="description" content="Monthly subscription pricing for [Brand Name], including cognitive profile access and self-learning materials.">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://[domain-placeholder]/pricing/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Pricing</p>
        <h1>One monthly plan for your profile and learning library.</h1>
        <p class="lead">
          [Brand Name] is planned as a monthly subscription. The payment provider will be Stripe,
          but checkout is not connected in this static version.
        </p>
      </div>
    </section>

    <section class="section-tight">
      <div class="container split">
        <article class="card card-pad pricing-card highlight">
          <span class="pricing-badge">Monthly subscription</span>
          <h2>[Plan Name]</h2>
          <p>For users who want an IQ-style assessment result, a cognitive profile, and access to self-learning materials.</p>
          <div class="price">[€X.XX] <span>/ month</span></div>

          <ul class="feature-list">
            <li>Focused IQ-style assessment.</li>
            <li>Overall score summary and context.</li>
            <li>Profile across reasoning, memory, attention, speed, and flexibility.</li>
            <li>Access to self-learning materials while subscribed.</li>
            <li>Monthly renewal until canceled.</li>
            <li>Stripe checkout planned.</li>
          </ul>

          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Start assessment</a>
            <a class="btn btn-secondary" href="/terms-of-use/">Read subscription terms</a>
          </div>
        </article>

        <div>
          <div class="notice">
            <strong>Replace before launch:</strong>
            Add the real monthly price, trial details if any, cancellation URL, billing descriptor,
            and the exact moment when access starts.
          </div>

          <div class="faq" style="margin-top:18px">
            <details open>
              <summary>How does billing work?</summary>
              <p>The intended model is monthly automatic renewal. Users should be clearly told the price, renewal schedule, and cancellation method before payment.</p>
            </details>

            <details>
              <summary>Can users cancel?</summary>
              <p>Yes. Cancellation should stop future renewals. You should clarify whether access continues until the end of the paid billing period.</p>
            </details>

            <details>
              <summary>Are refunds available?</summary>
              <p>Refunds are handled according to the Refund Policy. Digital content and profile access may affect refund eligibility under applicable laws.</p>
            </details>

            <details>
              <summary>Is there a free trial?</summary>
              <p>No trial is listed in this template. If you add one, update this page, the Terms, Refund Policy, checkout screens, and consent flow.</p>
            </details>
          </div>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="section-header">
          <p class="eyebrow">Included</p>
          <h2>What members can access.</h2>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Feature</th>
                <th>Included in monthly plan</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>IQ-style assessment</td>
                <td>Yes</td>
                <td>Focused online test experience. Final implementation may vary.</td>
              </tr>
              <tr>
                <td>Cognitive profile</td>
                <td>Yes</td>
                <td>Breakdown across multiple cognitive skill areas.</td>
              </tr>
              <tr>
                <td>Self-learning materials</td>
                <td>Yes</td>
                <td>Available while subscription is active.</td>
              </tr>
              <tr>
                <td>Clinical diagnosis</td>
                <td>No</td>
                <td>The service is educational and informational only.</td>
              </tr>
              <tr>
                <td>Payment processing</td>
                <td>Stripe planned</td>
                <td>Stripe integration is not included in this static site.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="cta-band">
          <p class="eyebrow">Start placeholder</p>
          <h2>Connect this button to your assessment flow later.</h2>
          <p>The current CTA uses a placeholder link. Replace it with your assessment or checkout URL when ready.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#">Start assessment</a>
            <a class="btn btn-secondary" href="/refund-policy/">Refund policy</a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
        <p>A research-informed platform for IQ-style assessment, cognitive profiling, and guided self-learning materials.</p>
        <p class="footer-meta">[Legal Company Name]<br>[Company Address]<br><a href="mailto:[support-email]">[support-email]</a></p>
      </div>
      <div class="footer-col"><h3>Platform</h3><ul><li><a href="/#platform">Overview</a></li><li><a href="/#profile">Cognitive Profile</a></li><li><a href="/#learning">Learning Materials</a></li></ul></div>
      <div class="footer-col"><h3>Plans</h3><ul><li><a href="/pricing/">Pricing</a></li><li><a href="/terms-of-use/">Subscription terms</a></li><li><a href="/refund-policy/">Refund policy</a></li></ul></div>
      <div class="footer-col"><h3>Support</h3><ul><li><a href="/#faq">FAQ</a></li><li><a href="mailto:[support-email]">Contact</a></li><li><a href="mailto:[privacy-email]">Privacy request</a></li></ul></div>
      <div class="footer-col"><h3>Legal</h3><ul><li><a href="/privacy-policy/">Privacy Policy</a></li><li><a href="/terms-of-use/">Terms of Use</a></li><li><a href="/cookie-policy/">Cookie Policy</a></li><li><a href="/refund-policy/">Refund Policy</a></li></ul></div>
    </div>
    <div class="container footer-bottom"><span>© 2026 [Legal Company Name]. All rights reserved.</span><span>Built for clear minds.</span></div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>We currently use only essential local storage for preferences. Update this notice if analytics or advertising cookies are added.</p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/privacy-policy/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Privacy Policy | [Brand Name]</title>
  <meta name="description" content="Privacy Policy for [Brand Name].">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://[domain-placeholder]/privacy-policy/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Legal</p>
        <h1>Privacy Policy</h1>
        <p class="lead">Last updated: 17 November 2026</p>
      </div>
    </section>

    <div class="container legal-wrap">
      <aside class="legal-toc">
        <strong>Contents</strong>
        <a href="#overview">Overview</a>
        <a href="#controller">Controller</a>
        <a href="#data">Data we collect</a>
        <a href="#use">How we use data</a>
        <a href="#legal-bases">Legal bases</a>
        <a href="#sharing">Sharing</a>
        <a href="#retention">Retention</a>
        <a href="#rights">Your rights</a>
        <a href="#security">Security</a>
        <a href="#children">Children</a>
        <a href="#contact">Contact</a>
      </aside>

      <article class="legal-content">
        <h2 id="overview">1. Overview</h2>
        <p>
          This Privacy Policy explains how [Legal Company Name] operating as [Brand Name] collects,
          uses, stores, and shares personal data when you visit our website, take an assessment,
          purchase a subscription, or use our digital services.
        </p>
        <p>
          [Brand Name] is intended for educational and self-understanding purposes. It is not a medical,
          psychological, employment, academic-admission, or clinical diagnostic service.
        </p>

        <h2 id="controller">2. Data controller</h2>
        <p>
          The data controller is [Legal Company Name], [Company Address], [Company Registration Number].
          You can contact us at <a href="mailto:[privacy-email]">[privacy-email]</a>.
        </p>
        <p>
          If a data protection representative or Data Protection Officer becomes required, details should
          be added here before launch.
        </p>

        <h2 id="data">3. Personal data we may collect</h2>
        <p>Depending on how the product is implemented, we may collect:</p>
        <ul>
          <li><strong>Account data:</strong> name, email address, password or authentication identifier, country, and account settings.</li>
          <li><strong>Assessment data:</strong> answers, response times, completion status, calculated score, cognitive profile, and related report information.</li>
          <li><strong>Subscription data:</strong> plan, renewal status, cancellation status, invoices, and customer identifiers from Stripe.</li>
          <li><strong>Payment data:</strong> payment card details are expected to be processed by Stripe, not stored directly by us.</li>
          <li><strong>Technical data:</strong> IP address, device type, browser, operating system, pages viewed, timestamps, and security logs.</li>
          <li><strong>Support data:</strong> messages you send to us, refund requests, complaints, and related correspondence.</li>
          <li><strong>Preference data:</strong> theme preference, cookie notice acknowledgement, language, and communication preferences.</li>
        </ul>

        <h2 id="use">4. How we use personal data</h2>
        <p>We may use personal data to:</p>
        <ul>
          <li>provide the assessment, score summary, cognitive profile, and self-learning materials;</li>
          <li>create and manage user accounts;</li>
          <li>process subscriptions, renewals, cancellations, and refund requests;</li>
          <li>respond to support and privacy requests;</li>
          <li>maintain security, prevent fraud, and debug technical issues;</li>
          <li>improve content, assessment flow, and product usability;</li>
          <li>send service-related notices, such as billing, account, or policy updates;</li>
          <li>comply with legal, tax, accounting, and regulatory obligations.</li>
        </ul>

        <h2 id="legal-bases">5. Legal bases for EU/EEA/UK users</h2>
        <p>Where GDPR or similar law applies, we rely on the following legal bases:</p>
        <ul>
          <li><strong>Contract:</strong> to provide the service, subscription, assessment, profile, and support.</li>
          <li><strong>Legitimate interests:</strong> to secure the service, prevent abuse, improve functionality, and communicate about non-marketing service matters.</li>
          <li><strong>Consent:</strong> for optional cookies, marketing emails, or other processing where consent is required.</li>
          <li><strong>Legal obligation:</strong> for tax, accounting, consumer-law, and compliance records.</li>
        </ul>

        <h2 id="sharing">6. Service providers and sharing</h2>
        <p>We may share personal data with trusted providers that help us operate the service, such as:</p>
        <ul>
          <li><strong>Payment processor:</strong> Stripe, for checkout, subscriptions, invoices, and fraud prevention.</li>
          <li><strong>Hosting providers:</strong> server, CDN, database, storage, logging, and security services.</li>
          <li><strong>Email providers:</strong> transactional emails and support communications.</li>
          <li><strong>Professional advisers:</strong> lawyers, accountants, auditors, and compliance consultants.</li>
          <li><strong>Authorities:</strong> where required by law or to protect rights, safety, and security.</li>
        </ul>
        <p>
          We do not sell personal data. If advertising or analytics tools are added in the future, this
          policy and the Cookie Policy should be updated before activation.
        </p>

        <h2>7. International transfers</h2>
        <p>
          Your data may be processed in countries outside your country of residence. Where required, we
          will use appropriate safeguards, such as standard contractual clauses, adequacy decisions, or
          equivalent transfer mechanisms.
        </p>

        <h2 id="retention">8. Data retention</h2>
        <p>
          We keep personal data only as long as reasonably necessary for the purposes described in this
          policy, including service operation, legal compliance, tax and accounting records, dispute
          resolution, fraud prevention, and enforcement of our Terms.
        </p>
        <p>
          Assessment and account data should be deleted or anonymized when no longer needed, subject to
          legal retention requirements and legitimate security needs.
        </p>

        <h2 id="rights">9. Your privacy rights</h2>
        <p>
          Depending on your location, you may have rights to access, correct, delete, restrict, object to,
          or receive a copy of your personal data. You may also have the right to withdraw consent where
          processing is based on consent.
        </p>
        <p>
          To exercise rights, contact <a href="mailto:[privacy-email]">[privacy-email]</a>. We may need
          to verify your identity before responding.
        </p>
        <p>
          EU/EEA/UK users may also have the right to lodge a complaint with a data protection authority.
        </p>

        <h2>10. Automated decision-making</h2>
        <p>
          The service may calculate assessment scores and generate profile insights automatically. These
          outputs are informational and educational. They are not intended to produce legal, employment,
          medical, educational-admission, credit, or similarly significant effects.
        </p>

        <h2 id="security">11. Security</h2>
        <p>
          We use reasonable technical and organizational measures designed to protect personal data.
          However, no online service can guarantee absolute security. Users should keep login credentials
          confidential and contact us if they suspect unauthorized access.
        </p>

        <h2 id="children">12. Children and age restrictions</h2>
        <p>
          The service is intended for users aged 18 or older. We do not knowingly collect personal data
          from children. If you believe a child has provided personal data, contact us so we can review
          and delete it where appropriate.
        </p>

        <h2>13. Changes to this policy</h2>
        <p>
          We may update this Privacy Policy from time to time. Material changes should be communicated
          through the website, email, account notice, or another appropriate method.
        </p>

        <h2 id="contact">14. Contact</h2>
        <p>
          Privacy contact: <a href="mailto:[privacy-email]">[privacy-email]</a><br>
          Support contact: <a href="mailto:[support-email]">[support-email]</a><br>
          Company: [Legal Company Name], [Company Address]
        </p>
      </article>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom">
      <span>© 2026 [Legal Company Name]. All rights reserved.</span>
      <span><a href="/terms-of-use/">Terms</a> · <a href="/cookie-policy/">Cookies</a> · <a href="/refund-policy/">Refunds</a></span>
    </div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>We currently use only essential local storage for preferences. Update this notice if analytics or advertising cookies are added.</p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/terms-of-use/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Terms of Use | [Brand Name]</title>
  <meta name="description" content="Terms of Use for [Brand Name].">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://[domain-placeholder]/terms-of-use/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Legal</p>
        <h1>Terms of Use</h1>
        <p class="lead">Last updated: 17 November 2026</p>
      </div>
    </section>

    <div class="container legal-wrap">
      <aside class="legal-toc">
        <strong>Contents</strong>
        <a href="#acceptance">Acceptance</a>
        <a href="#service">Service</a>
        <a href="#eligibility">Eligibility</a>
        <a href="#subscription">Subscription</a>
        <a href="#cancellation">Cancellation</a>
        <a href="#acceptable-use">Acceptable use</a>
        <a href="#ip">Intellectual property</a>
        <a href="#disclaimers">Disclaimers</a>
        <a href="#liability">Liability</a>
        <a href="#law">Governing law</a>
        <a href="#contact">Contact</a>
      </aside>

      <article class="legal-content">
        <h2 id="acceptance">1. Acceptance of these Terms</h2>
        <p>
          These Terms of Use govern your access to and use of [Brand Name], including our website,
          assessment experience, cognitive profile, subscription features, and self-learning materials.
          By using the service, you agree to these Terms.
        </p>
        <p>
          If you do not agree, do not use the service.
        </p>

        <h2 id="service">2. Description of the service</h2>
        <p>
          [Brand Name] provides an online IQ-style assessment, a cognitive profile, and educational
          self-learning materials. The service is intended for personal education, self-understanding,
          and general informational use.
        </p>
        <p>
          The service is not a medical device, psychological diagnosis, clinical evaluation, employment
          screening tool, academic-admission test, or legally certified intelligence test. Results should
          not be used as the sole basis for important life, medical, legal, employment, immigration,
          academic, or financial decisions.
        </p>

        <h2 id="eligibility">3. Eligibility and accounts</h2>
        <p>
          You must be at least 18 years old to use the service. You agree to provide accurate information,
          keep account credentials confidential, and notify us promptly if you suspect unauthorized access.
        </p>
        <p>
          We may suspend or terminate access if we reasonably believe you have violated these Terms,
          misused the service, or created risk for us, other users, or the platform.
        </p>

        <h2 id="subscription">4. Subscription and billing</h2>
        <p>
          [Brand Name] is planned as a monthly subscription service. Subscription pricing, renewal period,
          billing date, taxes, and checkout details will be shown before purchase.
        </p>
        <p>
          By purchasing a subscription, you authorize us and our payment processor, Stripe, to charge your
          selected payment method on a recurring monthly basis until you cancel or your subscription is
          otherwise terminated.
        </p>
        <p>
          Prices may change in the future. Where required by law, we will provide advance notice of material
          price changes and explain your options.
        </p>

        <h2 id="cancellation">5. Cancellation</h2>
        <p>
          You may cancel your subscription using the cancellation method provided in your account, checkout
          confirmation, or support flow. Cancellation stops future renewals, but does not necessarily create
          a refund for the current billing period.
        </p>
        <p>
          Unless otherwise stated at checkout or required by law, access may continue until the end of the
          paid subscription period after cancellation.
        </p>

        <h2>6. Digital content and EU consumer rights</h2>
        <p>
          If you are a consumer in the EU/EEA/UK or another jurisdiction with mandatory consumer rights,
          you may have statutory rights that cannot be excluded. Because [Brand Name] provides digital
          content and immediate online access, the checkout flow should clearly ask for any legally required
          consent to immediate performance and acknowledgement of how that affects withdrawal rights.
        </p>
        <p>
          Nothing in these Terms limits rights that cannot be limited under applicable law.
        </p>

        <h2 id="acceptable-use">7. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>copy, scrape, resell, or commercially exploit the service without permission;</li>
          <li>attempt to reverse engineer assessment scoring, security, or access controls;</li>
          <li>use bots, automated scripts, or load-testing tools without authorization;</li>
          <li>upload malware, interfere with the service, or attempt unauthorized access;</li>
          <li>misrepresent results as clinical, official, certified, or legally determinative;</li>
          <li>use the service for unlawful, harmful, discriminatory, or abusive purposes.</li>
        </ul>

        <h2 id="ip">8. Intellectual property</h2>
        <p>
          The website, assessment content, scoring presentation, learning materials, text, graphics,
          interface, software, and brand elements are owned by [Legal Company Name] or its licensors and
          are protected by intellectual property laws.
        </p>
        <p>
          Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license
          to use the service for personal, non-commercial purposes.
        </p>

        <h2>9. User content and feedback</h2>
        <p>
          If you send feedback, suggestions, support messages, or similar content, you grant us permission
          to use it to operate, improve, and develop the service without obligation to compensate you,
          unless prohibited by law.
        </p>

        <h2 id="disclaimers">10. Disclaimers</h2>
        <p>
          The service is provided on an “as is” and “as available” basis. We do not guarantee that results
          will be error-free, complete, uninterrupted, or suitable for any particular purpose.
        </p>
        <p>
          Assessment results can be affected by attention, device conditions, language comprehension,
          fatigue, interruptions, internet connection, and other factors.
        </p>

        <h2 id="liability">11. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, [Legal Company Name] will not be liable for indirect,
          incidental, special, consequential, punitive, or exemplary damages, including loss of profits,
          data, goodwill, or opportunity.
        </p>
        <p>
          To the maximum extent permitted by law, our total liability for claims relating to the service
          will not exceed the amount you paid to us for the service during the three months before the
          event giving rise to the claim, or [Fallback Amount], whichever is greater.
        </p>

        <h2>12. Changes to the service and Terms</h2>
        <p>
          We may update the service and these Terms from time to time. If changes are material, we will
          take reasonable steps to notify users. Continued use after changes become effective means you
          accept the updated Terms.
        </p>

        <h2 id="law">13. Governing law and disputes</h2>
        <p>
          These Terms are governed by the laws of [Governing Law Jurisdiction], excluding conflict-of-law
          rules. Courts or dispute-resolution bodies located in [Venue Placeholder] will have jurisdiction,
          except where mandatory consumer law provides otherwise.
        </p>

        <h2 id="contact">14. Contact</h2>
        <p>
          Legal contact: <a href="mailto:[legal-email]">[legal-email]</a><br>
          Support contact: <a href="mailto:[support-email]">[support-email]</a><br>
          Company: [Legal Company Name], [Company Address]
        </p>
      </article>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom">
      <span>© 2026 [Legal Company Name]. All rights reserved.</span>
      <span><a href="/privacy-policy/">Privacy</a> · <a href="/cookie-policy/">Cookies</a> · <a href="/refund-policy/">Refunds</a></span>
    </div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>We currently use only essential local storage for preferences. Update this notice if analytics or advertising cookies are added.</p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/cookie-policy/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Cookie Policy | [Brand Name]</title>
  <meta name="description" content="Cookie Policy for [Brand Name].">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://[domain-placeholder]/cookie-policy/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Legal</p>
        <h1>Cookie Policy</h1>
        <p class="lead">Last updated: 17 November 2026</p>
      </div>
    </section>

    <div class="container legal-wrap">
      <aside class="legal-toc">
        <strong>Contents</strong>
        <a href="#overview">Overview</a>
        <a href="#current-use">Current use</a>
        <a href="#types">Types</a>
        <a href="#choices">Choices</a>
        <a href="#future">Future tools</a>
        <a href="#contact">Contact</a>
      </aside>

      <article class="legal-content">
        <h2 id="overview">1. Overview</h2>
        <p>
          This Cookie Policy explains how [Legal Company Name] operating as [Brand Name] uses cookies,
          local storage, and similar technologies on our website and services.
        </p>
        <p>
          Cookies are small files stored on your device. Local storage is a browser feature that allows
          websites to store small amounts of information locally. Similar technologies may include pixels,
          SDKs, tags, and device identifiers.
        </p>

        <h2 id="current-use">2. Current use in this static version</h2>
        <p>
          In this static website version, we do not use analytics, advertising, or tracking cookies.
          We use local storage only for essential preference features:
        </p>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Technology</th>
                <th>Purpose</th>
                <th>Duration</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>theme</td>
                <td>Stores light or dark theme preference.</td>
                <td>Until cleared by user.</td>
                <td>Preference / essential functionality</td>
              </tr>
              <tr>
                <td>cookieNoticeAcknowledged</td>
                <td>Remembers that you dismissed the cookie notice.</td>
                <td>Until cleared by user.</td>
                <td>Preference / essential functionality</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 id="types">3. Types of cookies we may use later</h2>
        <p>If added in the future, cookies may fall into these categories:</p>
        <ul>
          <li><strong>Strictly necessary:</strong> required for login, security, payment flow, and service delivery.</li>
          <li><strong>Preferences:</strong> remember settings such as language, theme, and interface choices.</li>
          <li><strong>Analytics:</strong> help us understand website usage and improve performance.</li>
          <li><strong>Marketing:</strong> measure campaigns or show relevant advertising, only where allowed and consented to.</li>
        </ul>

        <h2 id="choices">4. Your choices</h2>
        <p>
          You can control cookies through your browser settings. You can also clear local storage from
          your browser. Blocking essential cookies or storage may affect login, checkout, security, or
          preference features.
        </p>
        <p>
          If we add non-essential analytics or advertising cookies, we should update the consent banner
          to allow users in applicable jurisdictions to accept, reject, or manage those technologies.
        </p>

        <h2 id="future">5. Future analytics, advertising, and pixels</h2>
        <p>
          Analytics and advertising tools are not active in this template. If Google Analytics, Meta Pixel,
          TikTok Pixel, PostHog, Plausible, or similar services are added, this Cookie Policy should be
          updated with provider names, purposes, durations, and opt-out options before launch.
        </p>

        <h2>6. Changes to this policy</h2>
        <p>
          We may update this Cookie Policy from time to time. The updated version will be posted on this page.
        </p>

        <h2 id="contact">7. Contact</h2>
        <p>
          For questions about cookies or privacy, contact
          <a href="mailto:[privacy-email]">[privacy-email]</a>.
        </p>
      </article>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom">
      <span>© 2026 [Legal Company Name]. All rights reserved.</span>
      <span><a href="/privacy-policy/">Privacy</a> · <a href="/terms-of-use/">Terms</a> · <a href="/refund-policy/">Refunds</a></span>
    </div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>We currently use only essential local storage for preferences. Update this notice if analytics or advertising cookies are added.</p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/refund-policy/index.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Refund Policy | [Brand Name]</title>
  <meta name="description" content="Refund Policy for [Brand Name].">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="https://[domain-placeholder]/refund-policy/">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/"><span class="brand-mark">B</span><span>[Brand Name]</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav-links" id="site-nav" aria-label="Main navigation">
        <a href="/#platform">Platform</a>
        <a href="/#profile">Cognitive Profile</a>
        <a href="/#learning">Learning</a>
        <a href="/pricing/">Pricing</a>
        <a href="/#faq">FAQ</a>
      </nav>
      <div class="header-actions">
        <button class="theme-toggle" type="button" aria-label="Toggle theme">☾</button>
        <a class="btn btn-primary btn-small" href="#">Start assessment</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">Legal</p>
        <h1>Refund Policy</h1>
        <p class="lead">Last updated: 17 November 2026</p>
      </div>
    </section>

    <div class="container legal-wrap">
      <aside class="legal-toc">
        <strong>Contents</strong>
        <a href="#overview">Overview</a>
        <a href="#subscription">Subscriptions</a>
        <a href="#eligible">Eligible cases</a>
        <a href="#not-eligible">Usually not eligible</a>
        <a href="#eu">EU consumer rights</a>
        <a href="#request">How to request</a>
        <a href="#chargebacks">Chargebacks</a>
        <a href="#contact">Contact</a>
      </aside>

      <article class="legal-content">
        <h2 id="overview">1. Overview</h2>
        <p>
          This Refund Policy explains how [Legal Company Name] operating as [Brand Name] reviews refund
          requests for subscriptions, digital assessment results, cognitive profiles, and self-learning
          materials.
        </p>
        <p>
          Because [Brand Name] provides digital content and immediate online access, refund eligibility
          may be limited once a user has accessed paid content, viewed a generated profile, or used member
          materials. This Policy does not limit rights that cannot be excluded under applicable law.
        </p>

        <h2 id="subscription">2. Monthly subscriptions</h2>
        <p>
          Subscriptions are planned to renew monthly until canceled. You can cancel future renewals through
          the cancellation method provided in your account, checkout confirmation, or support process.
        </p>
        <p>
          Unless required by law or approved by us, subscription fees are generally non-refundable after
          the paid period begins and digital content is made available.
        </p>

        <h2 id="eligible">3. Refunds we may approve</h2>
        <p>We may approve a refund, partial refund, or account credit in cases such as:</p>
        <ul>
          <li>duplicate charges caused by a technical or payment-processing error;</li>
          <li>unauthorized payment, subject to verification and payment-provider review;</li>
          <li>technical failure that prevented access to paid content and could not be resolved in a reasonable time;</li>
          <li>billing mistakes caused by our systems;</li>
          <li>other exceptional circumstances reviewed case by case.</li>
        </ul>

        <h2 id="not-eligible">4. Refunds usually not available</h2>
        <p>Refunds are usually not available when:</p>
        <ul>
          <li>you completed the assessment and accessed the cognitive profile;</li>
          <li>you accessed member self-learning materials;</li>
          <li>you forgot to cancel before renewal;</li>
          <li>you changed your mind after receiving digital content;</li>
          <li>you are dissatisfied with your score or profile interpretation;</li>
          <li>your device, internet connection, fatigue, interruptions, or environment affected performance.</li>
        </ul>

        <h2 id="eu">5. EU/EEA/UK consumer rights and digital content</h2>
        <p>
          Consumers in the EU/EEA/UK may have a statutory withdrawal right for online purchases. However,
          rules for digital content can differ when a consumer requests immediate access and acknowledges
          that this may affect withdrawal rights.
        </p>
        <p>
          Before launch, your checkout flow should clearly collect any required consent to immediate
          digital performance and acknowledgement regarding loss or limitation of withdrawal rights.
          This Policy must be aligned with the final checkout wording and applicable local law.
        </p>

        <h2 id="request">6. How to request a refund</h2>
        <p>
          To request a refund, contact <a href="mailto:[billing-email]">[billing-email]</a> within
          [Refund Request Window] of the charge. Include:
        </p>
        <ul>
          <li>the email address used for purchase;</li>
          <li>charge date and amount;</li>
          <li>Stripe receipt or invoice identifier if available;</li>
          <li>a brief explanation of the issue.</li>
        </ul>
        <p>
          We may request additional information to verify the transaction. Approved refunds will generally
          be returned to the original payment method through Stripe. Bank processing times may vary.
        </p>

        <h2 id="chargebacks">7. Chargebacks</h2>
        <p>
          If you believe a charge is incorrect, please contact us first so we can investigate. If you file
          a chargeback, we may suspend account access while the dispute is reviewed by the payment provider.
        </p>

        <h2>8. Changes to this policy</h2>
        <p>
          We may update this Refund Policy from time to time. The version posted at the time of your
          purchase generally applies to that purchase, except where a change is required by law.
        </p>

        <h2 id="contact">9. Contact</h2>
        <p>
          Billing contact: <a href="mailto:[billing-email]">[billing-email]</a><br>
          Support contact: <a href="mailto:[support-email]">[support-email]</a><br>
          Company: [Legal Company Name], [Company Address]
        </p>
      </article>
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-bottom">
      <span>© 2026 [Legal Company Name]. All rights reserved.</span>
      <span><a href="/privacy-policy/">Privacy</a> · <a href="/terms-of-use/">Terms</a> · <a href="/cookie-policy/">Cookies</a></span>
    </div>
  </footer>

  <div class="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
    <strong>Cookie notice</strong>
    <p>We currently use only essential local storage for preferences. Update this notice if analytics or advertising cookies are added.</p>
    <div class="cookie-actions">
      <button class="btn btn-primary btn-small" type="button" data-cookie-accept>OK</button>
      <a class="btn btn-secondary btn-small" href="/cookie-policy/">Cookie Policy</a>
      <button class="btn btn-ghost btn-small" type="button" data-cookie-dismiss>Dismiss</button>
    </div>
  </div>

  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/404.html" <<'EOF'
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found | [Brand Name]</title>
  <meta name="robots" content="noindex">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
  <main class="hero">
    <div class="container">
      <p class="eyebrow">404</p>
      <h1>Page not found.</h1>
      <p class="lead">The page you are looking for does not exist or has moved.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/">Go home</a>
        <a class="btn btn-secondary" href="/pricing/">View pricing</a>
      </div>
    </div>
  </main>
  <script src="/assets/js/main.js"></script>
</body>
</html>
EOF

cat > "$SITE_DIR/robots.txt" <<'EOF'
User-agent: *
Allow: /

Sitemap: https://[domain-placeholder]/sitemap.xml
EOF

cat > "$SITE_DIR/sitemap.xml" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="https://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://[domain-placeholder]/</loc>
  </url>
  <url>
    <loc>https://[domain-placeholder]/pricing/</loc>
  </url>
  <url>
    <loc>https://[domain-placeholder]/privacy-policy/</loc>
  </url>
  <url>
    <loc>https://[domain-placeholder]/terms-of-use/</loc>
  </url>
  <url>
    <loc>https://[domain-placeholder]/cookie-policy/</loc>
  </url>
  <url>
    <loc>https://[domain-placeholder]/refund-policy/</loc>
  </url>
</urlset>
EOF

cat > "$SITE_DIR/PLACEHOLDERS.md" <<'EOF'
# Placeholders to replace before launch

Replace these strings across the project:

- `[Brand Name]`
- `[Legal Company Name]`
- `[Company Address]`
- `[Company Registration Number]`
- `[domain-placeholder]`
- `[support-email]`
- `[privacy-email]`
- `[legal-email]`
- `[billing-email]`
- `[Plan Name]`
- `[€X.XX]`
- `[Refund Request Window]`
- `[Governing Law Jurisdiction]`
- `[Venue Placeholder]`
- `[Fallback Amount]`

Also update:

- CTA links currently pointing to `#`
- Stripe checkout URL
- cancellation URL
- billing descriptor
- final subscription terms
- final refund rules
- real cookie/analytics tools, if added
- company jurisdiction and VAT/tax details
EOF

cat > "$SITE_DIR/README.md" <<'EOF'
# [Brand Name] static marketing site

This is a fully static HTML/CSS/JS website for an IQ-style assessment, cognitive profile, and self-learning materials subscription.

## Pages

- `/` landing page
- `/pricing/` pricing page
- `/privacy-policy/`
- `/terms-of-use/`
- `/cookie-policy/`
- `/refund-policy/`
- `/404.html`

## Editing

Main styling: `assets/css/styles.css`

Main JavaScript: `assets/js/main.js`

Most content is plain HTML. Replace placeholders listed in `PLACEHOLDERS.md`.

## Local preview

From the project folder:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Caddy

Serve this directory as the site root with Caddy. Example:

```caddyfile
example.com, www.example.com {
    root * /var/www/iq-landing-site
    encode zstd gzip
    file_server
}
```

Use the fuller Caddy snippet from the deployment instructions if you want security headers and cache rules.
EOF

echo "Created static site in: $SITE_DIR"
echo "Next: replace placeholders, preview locally, commit, push, and deploy with Caddy."
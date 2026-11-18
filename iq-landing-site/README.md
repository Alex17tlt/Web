# [Brand Name] static marketing site

This is a fully static HTML/CSS/JS website for an IQ-style assessment, cognitive profile, and self-learning materials subscription.

## Pages

- `/` landing page
- `/pricing/` pricing page
- `/privacy-policy/`
- `/terms-of-use/`
- `/refund-policy/`
- `/404.html`

## Editing

Main styling: `assets/css/styles.css`

Main JavaScript: `assets/js/main.js`

Most content is plain HTML. The brand name, legal company name, address, registration number, support email, and billing email are set once in `site.json`. Other placeholders are listed in `PLACEHOLDERS.md`.

## Local preview

From the project folder:

```bash
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

The pages load `site.json` and fill in the brand and company details.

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

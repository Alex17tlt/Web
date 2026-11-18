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

Most content is plain HTML. The brand name, legal company name, address, and registration number are set once in `site.json`. Other placeholders are listed in `PLACEHOLDERS.md`.

## Local preview

From the project folder, fill those four values into a `dist` copy, then serve that copy:

```bash
python apply_site_config.py
python -m http.server 8080 --directory dist
```

Then open:

```text
http://localhost:8080
```

## Caddy

Serve the generated `dist` directory as the site root with Caddy. Example:

```caddyfile
example.com, www.example.com {
    root * /var/www/iq-landing-site/dist
    encode zstd gzip
    file_server
}
```

Use the fuller Caddy snippet from the deployment instructions if you want security headers and cache rules.

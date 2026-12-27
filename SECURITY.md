# Security Policy

## Scope

Serpent & Summit (`serpent-and-summit`) is a static HTML/CSS/JS Snakes & Ladders game with an Android package.

- No backend server, database, or cloud API.
- No authentication, user accounts, or secrets/API keys.
- Match saves, career stats, and preferences live exclusively in device `localStorage`.
- No external network requests (`fetch`, `XMLHttpRequest`, or `WebSocket`) during gameplay.

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories on the repository:

https://github.com/Satyamjha108/serpent-and-summit/security

## Static & Client-Side Hardening

- `netlify.toml` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- No `eval()`, `new Function()`, or `document.write()` usage in `src/`.
- External links use `rel="noopener noreferrer"`.
- Legal pages (`privacy.html` and `terms.html`) are linked from the footer.

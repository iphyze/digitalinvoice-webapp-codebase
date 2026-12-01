# Environment and private deployment policy (VAPT-10)

## What may run where

| Environment | Access | Data and credentials |
|---|---|---|
| Production | Only the approved public website, app and API | Live data only in production; normal application authentication, HTTPS and existing permissions remain mandatory. |
| Staging / QA | Private VPN, trusted network allow-list or authenticated access gateway; for static website/app, Apache Basic Auth is supported | Synthetic data, isolated DB, new JWT/encryption/cookie secrets, separate sandbox payment and integration keys, test mail sink, separate storage; never import live customer data or secrets. |
| Local | Direct loopback only for `APP_ENV=local`, `dev`, `development`; do not expose through tunnels, reverse proxies or LAN | Synthetic data, disposable database, sandbox-only external services. |

Use independent subdomain document roots and separate deployment destinations. Do not share cookie domains, keys, databases, storage or mail recipient lists between environments. Use test payment credentials and a separate webhook endpoint reachable only through a deliberately approved, authenticated test arrangement; do not expose a staging endpoint just to make a test pass. Do not configure production Google OAuth, Paystack, NRS, ERP or SMTP credentials in staging. Review the domain-wide HSTS requirements before enabling a test hostname; use valid HTTPS certificates and origin TLS (Cloudflare Full (strict) if used). No HTTP credentials. No staging deployment may redirect users to a live app or silently call production API.

## cPanel deployment gate

1. In cPanel > Domains locate the **staging** document root. If no staging environment is needed, keep it disabled. Back up current configuration outside all document roots; enable Show Hidden Files in File Manager.
2. Create a separate password file outside every web root (e.g. `/home/YOUR_CPANEL_USER/.private/teecoms-test.htpasswd`). Use cPanel Directory Privacy or generate a bcrypt password file locally with `htpasswd -B -c teecoms-test.htpasswd tester` (only use `-c` for initial creation). Upload only the hash file, with read permissions for the Apache authentication process and no public access. Use strong unique passwords. Replace the placeholder absolute path in `deploy/nonprod.htaccess.example`.
3. Use the supplied example as a **merge fragment**, not a replacement .htaccess. Append its SSLRequireSSL/AuthType/AuthName/AuthBasicProvider/AuthUserFile/Require block and X-Robots-Tag rules to the existing staged configuration. The listed common header values are the existing policy; do not duplicate them if already present. Preserve the exact generated/approved CSP, cache rules, rewrites, PHP handler and private-file rules. Ensure the required Apache modules (`mod_ssl`, `mod_auth_basic`, `mod_authn_file`, `mod_authz_core`, `mod_headers`, `mod_rewrite`) and AllowOverride permissions exist; a misconfiguration must fail closed. Replace hard-coded **redirect host checks and destinations** in the staged configuration with the exact staging hostname, never reflect arbitrary Host. Do not add a production-host redirect to staging. Enable HTTP-to-HTTPS redirection at the hosting/vhost level before authentication. Apache can authenticate before directory rewrites; the template uses SSLRequireSSL so an HTTP request that reaches it fails closed with 403 rather than a Basic challenge. If the host does not support SSLRequireSSL, have the provider implement equivalent TLS-only access before deployment; never remove this restriction to make a public staging site work. Use staging-specific TLS certificates.
4. Verify from an unauthenticated client: HTTPS returns `401` and `WWW-Authenticate: Basic` for pages, assets and nested routes; `X-Robots-Tag: noindex, nofollow` is present on ordinary responses and challenges. With approved test credentials, normal content loads and existing security headers remain. Verify HTTP redirects to **the same staging HTTPS hostname** without credentials (or is denied without a Basic challenge until the host-level redirect is configured). Test files, API and any child .htaccess, not just `/`. Keep staged data inaccessible until every access check passes. `noindex` is not an access-control boundary. Do not publish the template, docs, password file or secrets as static assets.

## Retire an unused `test.` hostname

Back up necessary non-sensitive material outside web roots, disable its vhost / remove deployment jobs and aliases, remove DNS records (including stale wildcard/CNAME routing where appropriate), revoke test credentials and certificates as appropriate, remove isolated data and files according to retention policy, and verify externally that it no longer serves an application. Never leave a dangling DNS target or a directory accessible through another vhost. Confirm production `app.` and `api.` remain reachable; they are intentionally public and are not staging.

## Basic Auth vs API integrations

Apache Basic Auth consumes the HTTP `Authorization` header; ERP Bearer and OAuth Basic credentials use that same header. Cross-origin browser preflights generally do not carry Basic credentials; third-party payment callbacks also cannot log in interactively. The staging API must therefore use an approved private network/VPN/IP allow-list or identity-aware gateway compatible with preflight, cookies, Authorization and test callbacks, rather than assuming this Basic template can be used unchanged for every integration. Never exempt the API, OPTIONS, webhook or ERP route publicly to make a test pass. Until that private access path is available, keep the API private/offline and run integration tests locally. Stage `APP_ENV=staging`, not local/dev, and keep HTTPS and secure cookies enabled. The environment banner and robots headers are advisory, not substitutes for network/hosting access control.

## Vite environment labels

Set these **in the build environment or existing .env.production for the production build** (do not ship .env files):

```dotenv
VITE_APP_ENV=production
VITE_API_BASE_URL=https://api.teecomsintegratedsolutions.ng/digitalinvoice-server/api
```

For a private stage, set `VITE_APP_ENV=staging` (or `test`) and `VITE_API_BASE_URL` to the isolated private API. Build with `npm run build`; deploy `dist/` including hidden files. Replace only the exact production API origin in the staging CSP's `connect-src` and `img-src` with the approved private API origin, preserve Google/Paystack, WASM, data and blob allowances. Replace fixed production redirect hostname in staged `.htaccess`; do not change the production copy. Ensure staging CORS/cookie settings and sandbox provider keys match the isolated stage. A missing production VITE_APP_ENV intentionally shows “Environment not configured”; labels are not credentials. Banner is rendered in normal page flow, uses current light/dark theme and is hidden for print. `VITE_*` values are public in compiled JS: never put secrets there.

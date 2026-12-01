# VAPT remediation — Step 2 (2026-12-01)

DigitalInvoice React/Vite app only. Apply with the Teecoms website Step 2 package. No PHP/API, database, authentication, payment or UI implementation changes.

| Finding | Change | Files | Verification |
|---|---|---|---|
| VAPT-08 / VAPT-12 (application part) | HTTPS redirect, HSTS, permissions, COOP, CORP, cross-domain policy, header suppression; existing CSP, SPA routing and cache directives retained | `public/.htaccess` | HTTPS headers and HTTP redirect, check popup and PDF integration |
| VAPT-15 | Host-specific RFC 9116 disclosure file with direct routing before the SPA fallback | `public/.well-known/security.txt`, `public/.htaccess` | 200 text/plain UTF-8; missing well-known file 404, not HTML |

## Install and deploy

- Ensure the parent domain and all subdomains have valid HTTPS before publishing HSTS with `includeSubDomains`. Confirm the security mailbox is created and monitored, and the corporate disclosure policy is published. No HSTS preload.
- Back up the app's current deployed `dist/` including hidden files and cPanel handler blocks. Merge the package into the source root. Install locked dependencies if needed, then run:

```bash
node --test tests/*.test.mjs tests/*.contract.cjs
node scripts/qaStep10.mjs --mode=source --csp-file=public/.htaccess
npm run build
node scripts/qaStep10.mjs --mode=built --csp-file=public/.htaccess
```

The existing cross-codebase contract test expects the API source at `../api/` relative to the app (or run the independent `node --test tests/vapt-step2.test.mjs`). No new dependency. Confirm `dist/.htaccess`, `dist/.well-known/security.txt`, `dist/index.html` and `dist/theme-init.js` exist before uploading; do not upload the source or `.env`. cPanel File Manager → Settings → Show Hidden Files. Upload the contents of the successful `dist/` into the app host document root. Preserve existing host-specific directives, PHP handler blocks if applicable, and use a clean release to prevent stale files. Apache/LiteSpeed must honour `.htaccess`, `mod_headers`, `mod_rewrite` and MIME settings. Use strict/full HTTPS between reverse proxy and origin; no untrusted forwarded-header exception. The HTTP redirect targets the confirmed app hostname. Do not use this production redirect template for local/staging deployments. Restore the previous complete release for rollback; cached HSTS may persist.

## Expected headers and CSP

```bash
curl -I http://app.teecomsintegratedsolutions.ng/
curl -I https://app.teecomsintegratedsolutions.ng/
curl -I https://app.teecomsintegratedsolutions.ng/theme-init.js
curl -I https://app.teecomsintegratedsolutions.ng/site.webmanifest
curl -I https://app.teecomsintegratedsolutions.ng/portal/vapt-verification-placeholder
curl -I https://app.teecomsintegratedsolutions.ng/.well-known/security.txt
curl -fsS https://app.teecomsintegratedsolutions.ng/.well-known/security.txt
curl -I https://app.teecomsintegratedsolutions.ng/.well-known/vapt-missing-verification.txt
```

Expected: HTTP 308 to HTTPS; app shell and SPA placeholder 200, theme-init and index no-cache, hashed assets existing one-year immutable cache; security.txt 200 text/plain UTF-8 and no-cache; missing well-known resource 404. HTTPS: HSTS `max-age=31536000; includeSubDomains`; COOP **`same-origin-allow-popups`** (not `same-origin`); CORP `same-origin`; `nosniff`, `DENY`, `strict-origin-when-cross-origin`, `camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`, cross-domain policies `none`; no `X-Powered-By`. Header removal for `Server` is best-effort; hosting may reinsert it. Ask hosting to minimise/remove it. The preexisting app CSP is byte-for-byte unchanged from the uploaded archive, including the production API origin, Google and Paystack, `wasm-unsafe-eval`, `connect-src data:`, blob workers and frame denial. No unrestricted script eval or inline script allowance was added. Payment Request API permission is denied as requested; the current source uses Paystack checkout URLs and no direct `PaymentRequest` usage was found. If real Paystack testing establishes a permission is required, allow only the required origins after review, not a blanket allowance.

The app and corporate security.txt have the same expiry `2027-12-01T00:00:00Z`, different canonical URLs. Renew before expiry and keep the policy URL and monitored mailbox current. The separate website package contains the read-only two-host live checker (`node scripts/check-security-headers.mjs https://teecomsintegratedsolutions.ng https://app.teecomsintegratedsolutions.ng`). API checks arrive later.

## Manual acceptance (required, actual built app under Apache/LiteSpeed)

- Google Sign-In popup, success, cancellation and MFA path; existing authentication and CSRF remain untouched.
- Paystack test-mode checkout redirect and popup if used, return/verification and cancellation; inspect popup communication and console permissions/CSP errors. Do not create a real charge for validation.
- Download actual generated invoice, credit note and payment receipt PDFs; confirm WebAssembly/data/blob allowances function and no CSP errors.
- Reload nested routes, including a real customer portal using authorised test data, and verify authentication/permissions still work. Check external theme-init light/dark prepaint and fresh cache behaviour. Website Turnstile and theme bootstrap must be verified using the website package.

Validation: 37 app source/contract tests passed (34 existing + 3 new), including existing API contract tests against an unmodified extracted API. The existing CSP string was compared byte-for-byte. Local Apache 2.4 HTTPS fixtures verified headers, app shell fallback, dotfile restrictions, direct disclosure file, missing well-known 404, theme script cache, and redirect path/query preservation. Full Vite build was blocked by missing installed `vite`; browser navigation was blocked by the environment. No actual Google, Paystack, PDF or customer portal end-to-end test was run. Other VAPT findings, API lockdown, rate limiting, non-production controls, and consolidated retest are later or infrastructure steps.

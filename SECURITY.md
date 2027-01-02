# Security Policy

## Supported Versions

Security fixes are applied to the latest code on the `main` branch deployed at [https://merocaro.com](https://merocaro.com).

| Version / Branch | Supported |
| :--- | :--- |
| `main` (latest) | Yes |
| Older commits / branches | No |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately through **GitHub Security Advisories**:

- https://github.com/yabindra-bhujel/merocaro/security/advisories/new

Please include:

- A clear description of the issue and its potential impact
- Steps to reproduce (or a minimal proof of concept)
- Affected URL, file, or component

## Scope

Relevant security areas for **merocaro** include:

- Cross-site scripting (XSS) in Markdown rendering or user inputs
- Unsafe link/image URL handling
- SQL injection or unsafe query handling in the local SQLite worker
- Google Drive OAuth flow and Cloudflare Worker auth endpoints (`workers/google-auth-worker.ts`)
- Security header misconfiguration (`CSP`, `COOP`, `COEP`)
- Dependency or GitHub Actions supply-chain vulnerabilities

By default, user notes, budgets, invoices, and settings are stored locally in the browser (SQLite OPFS / `localStorage`) and never leave the device. When a user opts in to Google Drive Sync, the Cloudflare Worker handles OAuth token exchange, refresh, and revocation using an `HttpOnly` refresh cookie, while backup files are uploaded directly from the browser to the user's own Google Drive (`drive.file` scope).

## Response Expectations

Reports are reviewed on a best-effort basis by the maintainer. You can generally expect an initial acknowledgment within a few days, followed by a fix or mitigation plan once reproduced.

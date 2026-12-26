# OWASP Top 10:2025 — build-time and review-time checklist

## Every PR fills this table. Empty cell = BLOCK.

| ID | Category | Status | Evidence |
|---|---|---|---|
| A01 | Broken Access Control (incl. SSRF) | [ ] | |
| A02 | Security Misconfiguration | [ ] | |
| A03 | Software Supply Chain Failures | [ ] | |
| A04 | Insecure Design | [ ] | |
| A05 | Injection | [ ] | |
| A06 | Cryptographic Failures | [ ] | |
| A07 | Authentication Failures | [ ] | |
| A08 | Software or Data Integrity Failures | [ ] | |
| A09 | Logging & Monitoring Failures | [ ] | |
| A10 | Mishandling of Exceptional Conditions | [ ] | |

Status values: `pass` | `fail` | `out-of-scope + reason`.

## Static page, no form, no login
Six rows have no surface. Write `out-of-scope: static page, no server code` in A01,
A04, A06, A07, A09 and A10, and spend the time on the four that are real:
A02 headers and CSP on the host, A03 where scripts and fonts come from, A05 anything
read from the URL into the page, A08 integrity of third-party files. As soon as there
is a form, a message link with user text or an API call, fill all ten properly.

## Category checks
- A01: ownership checks, allowlisted user URLs, private/metadata IP blocking, server-side role checks.
- A02: HSTS, nosniff, CSP frame-ancestors, no debug/admin consoles, no stack traces, CSP-safe token CSS.
- A03: lockfile, frozen install, pinned CI actions, SBOM, dependency scan, provenance.
- A04: threat model, abuse cases, rate limiting, resource limits.
- A05: parameterized queries, output encoding, allowlist sanitization, no concatenated SQL/shell/templates.
- A06: no MD5/SHA1 for security, secure cookies, TLS 1.2+, secrets out of code.
- A07: 5 attempts/15 min, session rotation, MFA, stuffing mitigation, NIST-aligned password policy.
- A08: signed CI/CD, no untrusted deserialization, verified updates and checksums.
- A09: auth failure logs, alerts, structured logs, PII redaction.
- A10: fail closed, no user stack traces, resource exhaustion controls, external-call timeouts/circuit breakers.

## CI wiring
```yaml
- run: npm ci --ignore-scripts
- run: osv-scanner --recursive .
- run: node .agents/skills/axiom/scripts/gate.mjs http://localhost:3000
```
A complete workflow is in `templates/axiom-starter/axiom-gate.yml`.

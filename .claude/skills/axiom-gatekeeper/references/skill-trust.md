# Trusting a skill

A skill is instructions plus code, run with everything the agent may do. In February
2026 Snyk scanned 3,984 public skills: 36.8% had some security issue, 13.4% a critical
one, and people confirmed 76 as malicious. Those are three different numbers.

## Before you install
Read `SKILL.md` and every script. Then:

```bash
node scripts/skill-audit.mjs inventory <folder>
node scripts/skill-audit.mjs lock
```

`inventory` shows what the code can use (shell, network, files, environment) and which
hosts it names. Ask whether the job needs that. `lock` writes `skills.lock.json` with a
hash of every file. Commit it, so a change to a skill appears in code review.

## Afterwards
`check` in CI and at the start of a project. It blocks on an unknown skill, a changed
file, new reach, and known attack patterns. A harmless match is accepted with a reason,
which stays in the lock: `lock --accept secrecy:"quotes an attack as an example"`.

## Signing, for whoever publishes skills
`keygen` once, `sign --key` per release, and publish the fingerprint somewhere other
than the repository: a site, a profile. Users run `check --pub key.pem`. A key found
next to the thing it signs proves nothing. A signature says *who*, never *safe*.

## What this does not do
| Risk (OWASP Agentic Skills Top 10, draft) | Here |
|---|---|
| AST01 Malicious Skills | known patterns only; a careful attacker passes |
| AST02 Supply Chain Compromise | lock and signature |
| AST03 Over-Privileged Skills | shown and compared, **not** enforced |
| AST04 Insecure Metadata | name mismatch, invisible characters |
| AST05 Untrusted External Instructions | flagged by wording |
| AST06 Weak Isolation | not covered: use the agent's sandbox and permission rules |
| AST07 Update Drift | lock |
| AST08 Poor Scanning | this is a static scan; read the code as well |
| AST09 No Governance | lock file in review, `inventory --user --json` for a list |
| AST10 Cross-Platform Reuse | the same hash is required in every folder |

A list of allowed hosts is only real when something outside the skill enforces it: the
agent's network sandbox. Set it there, using the hosts `inventory` prints.

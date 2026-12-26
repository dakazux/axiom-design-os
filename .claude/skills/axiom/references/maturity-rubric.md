# How mature is this design system?

Score a level only with evidence you opened. No evidence means the level below. Higher
is not always right: a team of three is well served at 2.

| Level | In one line |
|---|---|
| 0 | every page invents its own |
| 1 | a shared file exists, use is luck |
| 2 | tokens and core components, one owner, documented |
| 3 | versioned, tested, used by default |
| 4 | measured, and the numbers change what is done |
| 5 | products improve it; it changes without breaking them |

| Dimension | Evidence to open | 1 | 3 | 5 |
|---|---|---|---|---|
| Tokens | token source, `tokens.mjs check` | values in CSS | three layers, one source, dark theme | several platforms from one source, no drift |
| Token lifecycle | changelog, `$deprecated` | silent changes | deprecated with a successor | deprecated use blocked in CI, removed on a date |
| Components | package, states | pictures | all states and keyboard | products contribute |
| Adoption | `tokens.mjs use`, imports counted in product code | unknown | over half of new UI | reach, conformity and trust known per team; overrides falling |
| Agents | `tokens.mjs guide --check`, `AGENTS.md` | agents guess | a guide generated from the source | stale guide and invented tokens blocked in CI |
| Documentation | pages per component | list of names | when to use, when not, example | written from questions people asked |
| Accessibility | CI, conformance report | hoped for | automated in CI | also tested with disabled people |
| Releases | version history | copied files | semantic versions, notes | codemods, visual diffs |
| Support | where questions go, how old the oldest is | whoever is near | a named place, answered in days | questions change the documentation |
| People | time in the calendar, not in a plan | somebody's evening | an owner with set hours | survives a reorganisation |
| Governance | proposals, owner | nobody | owner and a way to ask | days from proposal to answer are known |

Report the shape, not the average: `tokens 3, adoption 1, access 2`. Let two people score
alone first; where they differ by two or more is the conversation worth having. The
lowest row that others depend on is the next piece of work. Name one step per dimension
that would raise it by one, with who and when. Keep the row in memory (`memory.mjs add system.maturity`), so the next
one can be compared.

This is a house rubric for conversation, not a certified standard.

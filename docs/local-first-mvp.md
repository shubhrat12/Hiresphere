# Local-first MVP: development preview

The home route now opens a public, browser-only text comparison. No new dependencies, AI API, account, or server are needed for this route. The legacy backend and routes remain for compatibility during development, not as production features.

## Run locally
From frontend: npm ci, npm start. Run regression tests with CI=true npm test -- --watchAll=false and build with npm run build. No backend is needed for the home route.

## Scoring contract v0.1
Coverage is the number of distinct detected job skills with a positive recognized resume mention divided by distinct detected job skills, rounded to a whole percent. Return no score when no job skills are recognized. All detected skills have equal weight. Evidence is a text excerpt, not proof of experience. The original software-focused dictionary is deliberately limited; negation is heuristic. This is not an ATS score or hiring probability.

No personal data is deliberately persisted or transmitted by the comparison screen. Text is held in React state. No external model, dataset, analytics, CDN or service is introduced by this feature.

## Remaining release gates
- Run full Jest suite and build; manual mobile, accessibility, privacy/network and cross-browser checks.
- Fix known limitations: ambiguous aliases, punctuation/negation edge cases, mandatory/preferred classification, support for other job families.
- Add PDF extraction with verified dependency license and bounds, parsing diagnostics, IndexedDB persistence and export/restore.
- Remove or isolate legacy API-dependent routes from public build, audit licenses and dependencies, verify hosting terms.
- Complete credential incident response in SECURITY.md; no public deployment without owner approval.

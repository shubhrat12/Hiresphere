# Local-first MVP: development preview

The home route now opens a public, browser-only resume comparison. PDF.js is the only dependency added for this route; no AI API, account, backend or paid service is needed. The legacy backend and routes remain for compatibility during development, not as production features.

## Run locally
From frontend: npm ci, npm start. Run regression tests with CI=true npm test -- --watchAll=false and build with npm run build. No backend is needed for the home route.

## Scoring contract v0.2
Overall coverage remains the number of distinct detected job skills with a positive recognized resume mention divided by distinct detected job skills, rounded to a whole percent. Return no score when no job skills are recognized. All detected skills have equal weight; the interface also reports mandatory, preferred and unclear groups separately rather than hiding a subjective weighting in one number.

Requirement priority is inferred from explicit cues and nearby headings such as required, must-have, preferred and nice-to-have. Evidence quality is reported as mention-only, applied or outcome-backed using visible action and measurement cues. These are reviewable heuristics, not claims of proficiency. Evidence is a text excerpt, not proof of experience. Recommendations never tell a user to invent a skill or result. The software-focused dictionary remains deliberately limited; negation and classification can be wrong. This is not an ATS score, hiring probability or eligibility decision.

## Local PDF extraction
PDF import uses exactly `pdfjs-dist` 6.5.438. The application copies the package's minified worker and Apache-2.0 license into the static build during installation/start/build; it does not use a CDN. Parsing explicitly disables PDF scripting and eval support. Current bounds are 5 MB, 20 pages, 50,000 extracted characters and a 20-second operation timeout. Password-protected, invalid, oversized and over-page-limit files are rejected. Parsing diagnostics disclose sparse/image-only text and replacement characters. OCR is intentionally not included.

The version was selected after checking Mozilla's published advisories: it is newer than the fixes for CVE-2024-4367 (4.2.67) and CVE-2026-16633 (6.2.108). Security-sensitive upgrades must remain exact and be re-reviewed before changing the pin.

No personal data is deliberately persisted or transmitted by the comparison screen. Text is held in React state. No external model, dataset, analytics, CDN or service is introduced by this feature.

## Remaining release gates
- Verify the real file chooser and extraction flow in Firefox, Safari and Edge; Chrome desktop and an effective 385 px responsive layout have been checked locally.
- Expand regression fixtures for mixed mandatory/preferred clauses, ambiguous aliases, punctuation/negation edge cases and non-software job families.
- Add IndexedDB persistence and export/restore; expand PDF fixtures and cross-browser coverage.
- Remove or isolate legacy API-dependent routes from public build, audit licenses and dependencies, verify hosting terms.
- Complete credential incident response in SECURITY.md; no public deployment without owner approval.
- Replace the legacy Create React App toolchain and resolve its inherited dependency advisories. The December 2026 production-tree audit still reports 56 advisories after updating direct Axios to 1.20.0; do not use `npm audit fix --force` without a tested migration.

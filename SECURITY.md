# Security and release gate

The legacy backend is **not approved for public deployment**. Do not use old committed credentials. Treat every real value formerly tracked in environment or compose files as compromised. Never paste secrets into issues, chat, or Git.

Owner action required before release:
1. Revoke and replace exposed inference API keys in the provider console. Review usage and billing.
2. Rotate any exposed database credentials and JWT signing secrets; invalidate existing sessions and review access logs.
3. Update only local or approved secret stores, never tracked files.
4. With explicit approval, follow GitHub's sensitive-data removal procedure (git-filter-repo, coordinated history rewrite, collaborator cleanup, GitHub Support as needed). Rotation comes first. Removing files from a new commit does not remove history, forks, caches, or other branches.
5. Review dependency advisories, rate limits, input size bounds, deletion, authentication, and data flows before considering the legacy backend for any public use.

The planned public MVP is static and local-first: no account, backend, hosted database, or inference API required. No resume uploads or external analytics by default.

Browser PDF import uses a same-origin bundled PDF.js worker, exact package pinning, file/page/text/time bounds, and `enableScripting: false` plus `isEvalSupported: false`. Do not replace the worker with a CDN URL. Review Mozilla PDF.js advisories before updating the pin and keep the distributed Apache-2.0 license copy in the build.

Report suspected vulnerabilities privately to the repository owner; do not include real credentials or personal resume data in a public issue.

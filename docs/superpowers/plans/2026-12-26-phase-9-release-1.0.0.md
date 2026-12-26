# Phase 9: release 1.0.0

Prepare `@gridwise/svelte` 1.0.0 after Phases 6–8 and the approved Phase 7 audit: a major changeset and every "0.x" statement brought to the post-1.0 wording `@gridwise/react` and `@gridwise/angular` use. No library code change, no public API change. The PR is opened, not merged: the Version Packages PR and the npm publish need the user's yes. Ledger: `.superpowers/sdd/phase-9-release-1.0.0/progress.md` (git-ignored).

| # | Task | Test |
| --- | --- | --- |
| 1 | `.changeset/release-1-0-0.md` (`major`), written for users as React's and Angular's 1.0 entries: what 1.0 means, no breaking changes from 0.3.2. Check for deprecated names to remove first (React's 1.0 removed its 0.6 ones); stop and report if any is a pre-1.0 rename | `readme.test.ts` ('1.0.0'): the changeset exists, is `major`, says nothing breaks |
| 2 | Post-1.0 wording: Versioning page (React's structure: "Since 1.0, only a major release…", deprecations until the next major; keeps "Differences from React" and "Features still coming"), the changelog page's intro, the README status note (root and npm copy), SECURITY.md (1.x table), CONTRIBUTING.md and `.changeset/README.md` bump types; D55 in DECISIONS | `readme.test.ts` and `apps/docs/tests/featureStatus.test.ts`: no "0.x"/"until 1.0" wording left; React's headings unchanged |
| 3 | What React, Vue and Angular changed at 1.0: the landing hero badge (Vue: "1.0 is stable", to the changelog), the issue form and repro template's version examples | docs test on the hero; `e2e/site.spec.ts`, `e2e/site-shell.spec.ts` |
| 4 | CLAUDE.md rule 14 and the Changesets line stay true after 1.0 | — |

Full check: lint, typecheck, test, build, size, test:pack, check:drift, site e2e in Docker.

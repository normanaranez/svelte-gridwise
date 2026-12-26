# Security Policy

## Supported versions

Security fixes are released for the latest minor version of `@gridwise/svelte`.
Since 1.0.0, only the most recent minor of the current major is supported; the `0.x`
releases that came before it are not.

| Version             | Supported |
| ------------------- | --------- |
| Latest `1.x` minor  | Yes       |
| Older `1.x` minors  | No        |
| `0.x`               | No        |

Please upgrade to the latest release before reporting, if you can.

## Reporting a vulnerability

**Please do not report security vulnerabilities in public issues, discussions or pull requests.**

Report them privately through GitHub Security Advisories:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability**
   (direct link: <https://github.com/normanaranez/svelte-gridwise/security/advisories/new>).
3. Describe the issue, the affected versions, and a proof of concept or steps to reproduce.

We aim to acknowledge reports within 3 business days and to share a fix timeline
within 10 business days. We'll keep you updated in the advisory, credit you in the
release notes if you wish, and request a CVE where appropriate.

## Scope

In scope: code published in the `@gridwise/svelte` npm package — for example XSS via
cell rendering, value formatters or exports, CSV/Excel formula injection in exports,
prototype pollution through persisted or imported grid config (`importConfig`,
storage adapters), and vulnerable runtime dependencies.

Out of scope: the documentation site, `examples/`, and issues that require an already
compromised page (e.g. an attacker who can run arbitrary script or supply arbitrary
Svelte components to the grid).

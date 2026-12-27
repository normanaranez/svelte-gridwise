# Changesets

This folder is managed by [Changesets](https://github.com/changesets/changesets).
Every pull request that changes the published behaviour of `@gridwise/svelte`
should include a changeset describing the change for the changelog.

## Adding a changeset

```sh
pnpm changeset
```

Pick the package(s), choose a bump type and write a short, user-facing summary.
A Markdown file is created in this folder; commit it with your change.

| Bump    | Use it for                                                          |
| ------- | ------------------------------------------------------------------- |
| `patch` | Bug fixes and internal changes with no API impact                   |
| `minor` | New, backwards-compatible features (new props, exports, themes...)  |
| `major` | Breaking changes to the public API, CSS variables or default styles |

Since 1.0.0 the public API follows semantic versioning: anything that breaks it is a
`major`. A renamed prop or value keeps working, marked `@deprecated`, until the next major.

Docs-only, test-only or tooling-only changes don't need a changeset. The `docs`
app is private and ignored.

## Releasing

Maintainers don't run anything by hand. On every push to `master` the
[release workflow](../.github/workflows/release.yml) either opens/updates a
"Version Packages" pull request (`pnpm version-packages`) or, once that PR is
merged, publishes to npm with provenance (`pnpm release`).

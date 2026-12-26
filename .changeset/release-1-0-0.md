---
'@gridwise/svelte': major
---

**1.0: the API is stable.** Every feature of `@gridwise/react` is ported and tested (see the [parity inventory](https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md)). From here on the public API follows semantic versioning: only a major release breaks anything, a minor release adds features and a patch release fixes bugs. A renamed prop or value keeps working, marked `@deprecated` so your editor strikes it through, until the next major release. See [Versioning & Upgrading](https://normanaranez.github.io/svelte-gridwise/versioning) for what counts as the public API.

No breaking changes from 0.3.2: nothing is removed or renamed, so upgrading needs no code changes. The one deprecated option, `toolbarControls.sidebarToggle`, does nothing since the sidebar got its own button strip (as in `@gridwise/react` since 4.6); it still warns once in development and keeps working until the next major release.

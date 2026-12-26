# Framework switcher patches

**Applied** (2026-12-26): react-gridwise#73, vue-gridwise#34 and angular-gridwise#23 merged these patches, so all four
docs sites link each other; each repo's `e2e/frameworks.spec.ts` covers its Svelte link. The patches stay here as the
record of what was proposed.

GridWise ships for four frameworks; when these were written, the React, Vue and Angular docs sites listed only three. These patches add
Svelte (`@gridwise/svelte`, <https://normanaranez.github.io/svelte-gridwise/>) to each sibling site's framework list,
header switcher, landing "One grid, N frameworks" section and getting-started "Using …?" note, plus the tests that
list the frameworks. Svelte goes last in every list, as it does on this site, and uses the same Svelte mark as
`apps/docs/src/components/landing/FrameworkIcon.svelte`.

The switcher, landing cards and getting-started note all read `FRAMEWORKS`, so each patch mostly adds one entry and
one icon. The landing card grid changes from three columns to a 2×2 layout (`sm:grid-cols-2`, as on this site) so
four cards fill it evenly.

| Patch | Base | Changes |
| --- | --- | --- |
| `react-gridwise.patch` | `aed373c` | `apps/docs/src/brand/frameworks.ts` (Svelte entry, id, count comment), `components/site/FrameworkIcon.tsx` (Svelte mark), `components/landing/Frameworks.tsx` (2×2 grid), `e2e/frameworks.spec.ts` (Svelte switcher link, "four frameworks" card, getting-started link) |
| `vue-gridwise.patch` | `f1723be` | Same files as React, in their Vue versions: `brand/frameworks.ts`, `site/FrameworkIcon.vue`, `landing/Frameworks.vue`, `e2e/frameworks.spec.ts` |
| `angular-gridwise.patch` | `f6e12e5` | `projects/docs/src/app/brand/frameworks.ts` and its `.spec.ts` (four frameworks, list names), `site/framework-icon.ts` (Svelte mark), `overview/frameworks.ts` (2×2 grid, doc comment), `site/framework-switcher.spec.ts` (Svelte link), `e2e/frameworks.spec.ts`, `README.md` (family list) |

## Applying

From the `gridwise` folder that holds all four repos:

```sh
git -C react-gridwise apply ../svelte-gridwise/docs/framework-switcher-patches/react-gridwise.patch
git -C vue-gridwise apply ../svelte-gridwise/docs/framework-switcher-patches/vue-gridwise.patch
git -C angular-gridwise apply ../svelte-gridwise/docs/framework-switcher-patches/angular-gridwise.patch
```

Run `git apply --check` first to confirm a patch still applies. If the repo has moved on since the base commit, use
`git apply -3`. Then run that repo's checks: its typecheck and lint, the Angular unit tests (`frameworks.spec.ts`,
`framework-switcher.spec.ts`), and the Playwright `e2e/frameworks.spec.ts`. Visual snapshots of the landing page,
if any, need re-recording for the 2×2 grid.

---
'@gridwise/svelte': minor
---

New: `DataGridThemeProvider` themes every grid in your app at once. Wrap your app (or any part of it) and every `DataGrid` inside takes its `theme` and `colorMode`:

```svelte
<DataGridThemeProvider theme={themes.material} colorMode="dark">
  <App />
</DataGridThemeProvider>
```

A grid's own `theme` and `colorMode` props still win over the provider's, and the nearest provider replaces any outer one (nothing is merged, as in `@gridwise/react`). When the provider's props change, the grids inside follow, and it renders the same on the server as in the browser. Its `density` prop has no effect, as in `@gridwise/react`: set a grid's starting density with `initialConfig.density`.

Fixed: the screen-reader instructions on the group panel's chips now follow a change of `locale`; before, they kept the first locale's wording.

Translations (`locale`) and right-to-left layouts (`dir="rtl"`) already worked in 0.2.0. They are now covered by tests: the grid's strings are checked against the locale group by group, and right-to-left layouts are checked in a real browser (the left and right arrow keys swap, start-pinned columns sit on the right, and dragging a resize handle follows the mirrored layout). The docs site's examples can now be switched to any theme preset or to right-to-left from the header.

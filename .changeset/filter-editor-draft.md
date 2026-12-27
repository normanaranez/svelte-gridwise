---
'@gridwise/svelte': patch
---

Filter editors keep a condition chosen before its value. "Greater than" used to jump back to "Equals" until a value was typed. Sections in the sidebar's Filters tab also stay open when you empty their value; they open when a filter arrives, and after that only you close them.

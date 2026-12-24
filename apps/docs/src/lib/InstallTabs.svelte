<!--
  Install command with npm / pnpm / yarn / bun tabs and a copy button (React's InstallTabs). The choice is remembered
  and shared by every instance on the site; it is read after mount, so the prerendered HTML (npm) hydrates unchanged.
-->
<script lang="ts" module>
  const MANAGERS = [
    { id: 'npm', command: 'npm install' },
    { id: 'pnpm', command: 'pnpm add' },
    { id: 'yarn', command: 'yarn add' },
    { id: 'bun', command: 'bun add' },
  ] as const;
  type Manager = (typeof MANAGERS)[number]['id'];

  const KEY = 'docs:pm';
  const EVENT = 'docs:pm-change';

  function storedManager(): Manager {
    try {
      const v = localStorage.getItem(KEY);
      return MANAGERS.some((m) => m.id === v) ? (v as Manager) : 'npm';
    } catch {
      return 'npm';
    }
  }
</script>

<script lang="ts">
  let { pkg = '@gridwise/svelte', class: className = '' }: { pkg?: string; class?: string } = $props();

  let pm = $state<Manager>('npm');
  let copied = $state(false);
  const tabs: HTMLButtonElement[] = [];
  const uid = $props.id();

  $effect(() => {
    const sync = () => (pm = storedManager());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => () => clearTimeout(timer));

  function choose(id: Manager) {
    pm = id;
    try {
      localStorage.setItem(KEY, id);
    } catch {
      // private mode: the choice just isn't remembered
    }
    window.dispatchEvent(new Event(EVENT));
  }

  // Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation).
  function onkeydown(e: KeyboardEvent, i: number) {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta && e.key !== 'Home' && e.key !== 'End') return;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? MANAGERS.length - 1 : (i + delta + MANAGERS.length) % MANAGERS.length;
    e.preventDefault();
    choose(MANAGERS[to]!.id);
    tabs[to]?.focus();
  }

  const command = $derived(`${MANAGERS.find((m) => m.id === pm)!.command} ${pkg}`);

  function copy() {
    // No clipboard on an insecure origin, and a denied permission rejects: then nothing was copied and nothing says so.
    navigator.clipboard
      ?.writeText(command)
      .then(() => {
        copied = true;
        clearTimeout(timer);
        timer = setTimeout(() => (copied = false), 1500);
      })
      .catch(() => {});
  }
</script>

<div class="not-prose gw-card my-4 overflow-hidden {className}">
  <div role="tablist" aria-label="Package manager" class="flex gap-1 border-b border-line px-2 pt-2">
    {#each MANAGERS as m, i (m.id)}
      <button
        bind:this={tabs[i]}
        role="tab"
        type="button"
        id="{uid}-tab-{m.id}"
        aria-selected={pm === m.id}
        aria-controls="{uid}-panel"
        tabindex={pm === m.id ? 0 : -1}
        onclick={() => choose(m.id)}
        onkeydown={(e) => onkeydown(e, i)}
        class="-mb-px border-b-2 px-3 py-2 font-mono text-xs font-medium transition-colors {pm === m.id
          ? 'border-gw-blue-500 text-heading'
          : 'border-transparent text-fg-muted hover:text-heading'}">{m.id}</button
      >
    {/each}
  </div>
  <div role="tabpanel" id="{uid}-panel" aria-labelledby="{uid}-tab-{pm}" class="flex items-center gap-3 px-4 py-3">
    <code class="min-w-0 flex-1 font-mono text-sm break-words text-heading"
      ><span aria-hidden="true" class="me-2 text-gw-blue-700 select-none dark:text-gw-mint-400">$</span>{command}</code
    >
    <button
      type="button"
      onclick={copy}
      class="shrink-0 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-heading transition-colors hover:bg-hover"
      ><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button
    >
  </div>
</div>

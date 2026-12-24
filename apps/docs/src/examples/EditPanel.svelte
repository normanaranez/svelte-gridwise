<!-- MasterDetailForm.svelte's panel: a small form that saves the row through `onSave`. -->
<script lang="ts">
  import type { Person } from './mockApi';

  let { person, onSave }: { person: Person; onSave: (next: Person) => void } = $props();

  // Drafts start from the row, and follow it when it changes (a saved row comes back as a new object).
  let title = $derived(person.title);
  let status = $derived<Person['status']>(person.status);
</script>

<form
  style:display="flex"
  style:gap="12px"
  style:align-items="end"
  style:flex-wrap="wrap"
  style:font-size="13px"
  onsubmit={(e) => {
    e.preventDefault();
    onSave({ ...person, title, status });
  }}
>
  <label style:display="grid" style:gap="4px">
    Title
    <input bind:value={title} style:padding="4px 6px" style:border="1px solid #94a3b8" style:border-radius="4px" />
  </label>
  <label style:display="grid" style:gap="4px">
    Status
    <select bind:value={status} style:padding="4px 6px">
      <option value="active">Active</option>
      <option value="on-leave">On leave</option>
      <option value="inactive">Inactive</option>
    </select>
  </label>
  <button type="submit" style:padding="4px 12px" style:border="1px solid #94a3b8" style:border-radius="4px">Save</button>
</form>

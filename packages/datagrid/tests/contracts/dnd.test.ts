// Spike S2 (keyboard part): @dnd-kit/svelte 0.5 with the grid's sensor config.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import DndHeaders from './fixtures/DndHeaders.svelte';

// jsdom has no Web Animations API; dnd-kit reads running animations when a drag starts.
beforeAll(() => {
  document.getAnimations ??= () => [];
  Element.prototype.getAnimations ??= () => [];
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

describe('dnd-kit svelte contract (S2)', () => {
  it('Space lifts a header', async () => {
    const onstart = vi.fn();
    render(DndHeaders, { onstart, onsort: vi.fn() });
    await tick();
    const name = screen.getByText('Name');
    name.focus();
    await fireEvent.keyDown(name, { key: ' ', code: 'Space' });
    expect(onstart).toHaveBeenCalledWith('Name');
  });

  it('Enter reaches the header (sorts) and does not lift', async () => {
    const onstart = vi.fn();
    const onsort = vi.fn();
    render(DndHeaders, { onstart, onsort });
    await tick();
    const name = screen.getByText('Name');
    name.focus();
    await fireEvent.keyDown(name, { key: 'Enter', code: 'Enter' });
    expect(onstart).not.toHaveBeenCalled();
    expect(onsort).toHaveBeenCalledWith('Name');
  });

  it('the provider alone binds the default sensors first, so Enter lifts (why the grid passes a manager)', async () => {
    const onstart = vi.fn();
    render(DndHeaders, { onstart, onsort: vi.fn(), preconfigured: false });
    await tick();
    const name = screen.getByText('Name');
    name.focus();
    await fireEvent.keyDown(name, { key: 'Enter', code: 'Enter' });
    expect(onstart).toHaveBeenCalledWith('Name');
  });
});

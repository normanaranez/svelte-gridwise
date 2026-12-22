// Spike S2 (keyboard part): @dnd-kit/svelte 0.5 with the grid's sensor config.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { DragDropManager } from '@dnd-kit/dom';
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
    render(DndHeaders, { onstart, onsort: vi.fn(), mode: 'props' });
    await tick();
    const name = screen.getByText('Name');
    name.focus();
    await fireEvent.keyDown(name, { key: 'Enter', code: 'Enter' });
    expect(onstart).toHaveBeenCalledWith('Name');
  });

  it.each([
    ['manager', false],
    ['manager-only', true],
  ] as const)('a header added after mount with mode %s: Enter lifts = %s', async (mode, lifts) => {
    const onstart = vi.fn();
    const { rerender } = render(DndHeaders, { onstart, onsort: vi.fn(), mode });
    await tick();
    await rerender({ extra: true });
    await tick();
    const city = screen.getByText('City');
    city.focus();
    await fireEvent.keyDown(city, { key: 'Enter', code: 'Enter' });
    if (lifts) expect(onstart).toHaveBeenCalledWith('City');
    else expect(onstart).not.toHaveBeenCalled();
  });

  it('a manager without the same sensors prop keeps the grid sensors on headers present at mount', async () => {
    const onstart = vi.fn();
    render(DndHeaders, { onstart, onsort: vi.fn(), mode: 'manager-only' });
    await tick();
    const name = screen.getByText('Name');
    name.focus();
    await fireEvent.keyDown(name, { key: 'Enter', code: 'Enter' });
    expect(onstart).not.toHaveBeenCalled();
  });

  it('the owner destroys the manager it passed in on unmount (the provider does not)', async () => {
    let destroy: ReturnType<typeof vi.spyOn> | undefined;
    const onmanager = (m: DragDropManager) => {
      destroy = vi.spyOn(m, 'destroy');
    };
    const { unmount } = render(DndHeaders, { onstart: vi.fn(), onsort: vi.fn(), onmanager });
    await tick();
    expect(destroy).not.toHaveBeenCalled();
    unmount();
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});

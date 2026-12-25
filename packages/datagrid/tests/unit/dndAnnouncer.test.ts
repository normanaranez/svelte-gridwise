// Svelte-only: `DndAnnouncer` (features/dnd/dndAccessibility.ts) turns dnd-kit drag events into announcements. dnd-kit
// hands a registered plugin new options by assigning `options` (`manager.plugins = [...]`, `plugin.configure()`), so
// the announcer reads them when an event comes, not when it was built.
import { DragDropManager } from '@dnd-kit/dom';
import { DndAnnouncer, type DndAnnouncerOptions } from '../../src/features/dnd/dndAccessibility';

const options = (word: string, announce: (text: string) => void): DndAnnouncerOptions => ({
  announce,
  announcements: { dragstart: () => `${word} start`, dragend: () => `${word} end` },
});

describe('DndAnnouncer', () => {
  it('announces each configured event through announce', () => {
    const announce = vi.fn();
    const manager = new DragDropManager({ plugins: [DndAnnouncer.configure(options('first', announce))] });
    manager.monitor.dispatch('dragstart', { operation: manager.dragOperation } as never);
    expect(announce).toHaveBeenCalledWith('first start');
    manager.destroy();
  });

  it('uses options given after it was created', () => {
    const before = vi.fn();
    const after = vi.fn();
    const manager = new DragDropManager({ plugins: [DndAnnouncer.configure({ announce: before, announcements: {} })] });
    manager.plugins = [DndAnnouncer.configure(options('second', after))];
    manager.monitor.dispatch('dragstart', { operation: manager.dragOperation } as never);
    manager.monitor.dispatch('dragend', { operation: manager.dragOperation, canceled: false } as never);
    expect(after.mock.calls).toEqual([['second start'], ['second end']]);
    expect(before).not.toHaveBeenCalled();
    manager.destroy();
  });

  it('stops announcing once destroyed', () => {
    const announce = vi.fn();
    const manager = new DragDropManager({ plugins: [DndAnnouncer.configure(options('gone', announce))] });
    const plugin = manager.registry.plugins.get(DndAnnouncer as never) as unknown as DndAnnouncer;
    plugin.destroy();
    manager.monitor.dispatch('dragstart', { operation: manager.dragOperation } as never);
    expect(announce).not.toHaveBeenCalled();
    manager.destroy();
  });
});

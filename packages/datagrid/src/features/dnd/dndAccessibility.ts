/**
 * The grid's drag-and-drop accessibility, React's `@dnd-kit/core` `Accessibility` on top of `@dnd-kit/dom`.
 *
 * `@dnd-kit/dom` 0.5.4's own `Accessibility` plugin appends its instructions and live region to `document.body` (it
 * has no container option), writes drag-over and drag-move announcements after a 500 ms debounce, and sets
 * `aria-roledescription="draggable"`, `aria-grabbed` and an always-present `aria-pressed` on every handle. React hands
 * dnd-kit `container: portal` and gets `useSortable`'s attributes. So the grid leaves that plugin out: `DndAnnouncer`
 * only turns drag events into announcements, `DndLiveRegion.svelte` renders React's instructions and live region into
 * the grid's portal, and the sortables render React's attributes in their markup (Phase 7 audit, D14, D49).
 */
import { getContext, setContext } from 'svelte';
import { Plugin } from '@dnd-kit/abstract';
import type { DragDropManager } from '@dnd-kit/dom';

type DndEvent = 'dragstart' | 'dragmove' | 'dragover' | 'dragend';
// The monitor's events differ per type, so an announcement takes the event it is registered for (`never` here accepts
// each); they read only `operation`, and `canceled` on dragend.
type GetAnnouncement = (event: never, manager: DragDropManager) => string | undefined;

export interface DndAnnouncerOptions {
  announcements: Partial<Record<DndEvent, GetAnnouncement>>;
  /** Shows the text in the context's live region (React's `announce`: a falsy result announces nothing). */
  announce: (text: string) => void;
}

const EVENTS: DndEvent[] = ['dragstart', 'dragmove', 'dragover', 'dragend'];

export class DndAnnouncer extends Plugin<DragDropManager, DndAnnouncerOptions> {
  #off: (() => void)[];

  // dnd-kit hands a registered plugin new options by assigning `options`, so each event reads the live ones.
  constructor(manager: DragDropManager, options?: DndAnnouncerOptions) {
    super(manager, options);
    this.#off = EVENTS.map((name) =>
      manager.monitor.addEventListener(name as 'dragstart', (event: unknown) => {
        const get = this.options?.announcements[name] as ((e: unknown, manager: DragDropManager) => string | undefined) | undefined;
        const text = get?.(event, manager);
        if (text) this.options?.announce(text);
      }),
    );
  }

  override destroy(): void {
    super.destroy();
    for (const off of this.#off) off();
    this.#off = [];
  }
}

const KEY = Symbol('dgDndDescribedBy');

/** The id of the drag context's instructions, for its sortables' `aria-describedby` (React's `DndDescribedBy-…`). */
export function setDndDescribedBy(get: () => string): void {
  setContext(KEY, get);
}

export function useDndDescribedBy(): () => string | undefined {
  const get = getContext<(() => string) | undefined>(KEY);
  return () => get?.();
}

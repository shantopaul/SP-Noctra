const THEME_TOGGLE_ATTRS = new Set([
  'class',
  'data-theme',
  'data-bs-theme',
  'data-color-mode',
  'data-color-scheme',
  'data-mode',
  'data-ui-theme',
  'data-appearance',
]);

const LARGE_MUTATION_THRESHOLD = 25;
const RE_EVALUATE_DEBOUNCE_MS = 180;
const MAX_PENDING_NODES = 80;

export function isSpNoctraOwnedAttr(attrName: string | null): boolean {
  if (!attrName) return false;
  return attrName.startsWith('data-sp-noctra');
}

export function isThemeToggleAttribute(attrName: string | null): boolean {
  if (!attrName) return false;
  return THEME_TOGGLE_ATTRS.has(attrName.toLowerCase());
}

export function isSpNoctraOwnedNode(node: Node): boolean {
  if (!(node instanceof Element)) return false;
  if (node.hasAttribute('data-sp-noctra')) return true;
  if (node.id && node.id.startsWith('sp-noctra-')) return true;
  return false;
}

export interface ObserverCallbacks {
  /** Called for batched newly inserted DOM elements when active. */
  onSubtreeAdded: (roots: Element[]) => void;
  /** Called (debounced) when site toggles theme, swaps stylesheets, navigates SPA, or replaces large DOM. */
  onReevaluateNeeded: () => void;
}

/**
 * Coordinates:
 * 1. Lightweight theme-toggle + SPA route watcher (stays active even on dormant dark sites).
 * 2. Batched, throttled DOM subtree observer (active ONLY while theming a page).
 */
export class NoctraObserver {
  private callbacks: ObserverCallbacks;
  private domObserver: MutationObserver | null = null;
  private themeObserver: MutationObserver | null = null;
  private pendingElements = new Set<Element>();
  private flushRaf: number | null = null;
  private reevaluateTimer: number | null = null;
  private muted = false;
  private spaHooked = false;
  private origPushState: History['pushState'] | null = null;
  private origReplaceState: History['replaceState'] | null = null;
  private lastHref = '';

  private readonly handlePopState = () => this.scheduleSpaCheck();
  private readonly handleHashChange = () => this.scheduleSpaCheck();

  constructor(callbacks: ObserverCallbacks) {
    this.callbacks = callbacks;
    this.lastHref = typeof window !== 'undefined' ? window.location.href : '';
  }

  /**
   * Executes synchronous SP Noctra DOM writes without triggering self-mutation loops.
   */
  public runMuted(fn: () => void): void {
    const prev = this.muted;
    this.muted = true;
    try {
      fn();
    } finally {
      this.muted = prev;
    }
  }

  /**
   * Lightweight watcher for site theme toggles (`html`/`body` class or data-theme) and SPA routes.
   * Safe to keep running on already-dark sites with virtually zero CPU cost.
   */
  public startGlobalWatchers(): void {
    if (
      !this.themeObserver &&
      typeof MutationObserver !== 'undefined' &&
      document.documentElement
    ) {
      this.themeObserver = new MutationObserver((mutations) => {
        if (this.muted) return;
        for (const mutation of mutations) {
          if (mutation.type !== 'attributes') continue;
          if (isSpNoctraOwnedAttr(mutation.attributeName)) continue;
          if (isThemeToggleAttribute(mutation.attributeName)) {
            this.scheduleReevaluate();
            return;
          }
        }
      });

      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: Array.from(THEME_TOGGLE_ATTRS),
      });

      if (document.body) {
        this.themeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: Array.from(THEME_TOGGLE_ATTRS),
        });
      }
    }

    this.hookSpaNavigation();
  }

  /**
   * Starts full batched childList/stylesheet observation for dynamic content while active.
   */
  public startContentObserver(): void {
    if (this.domObserver || typeof MutationObserver === 'undefined' || !document.documentElement) {
      return;
    }

    this.domObserver = new MutationObserver((mutations) => {
      if (this.muted) return;

      let addedCount = 0;
      let stylesheetChanged = false;

      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          const target = mutation.target;
          if (
            target instanceof Element &&
            !isSpNoctraOwnedNode(target) &&
            target !== document.documentElement &&
            target !== document.body &&
            this.pendingElements.size < MAX_PENDING_NODES
          ) {
            this.pendingElements.add(target);
          }
          continue;
        }

        if (mutation.type !== 'childList') continue;

        for (const node of Array.from(mutation.addedNodes)) {
          if (!(node instanceof Element)) continue;
          if (isSpNoctraOwnedNode(node)) continue;

          if (
            node.tagName === 'STYLE' ||
            (node.tagName === 'LINK' &&
              (node as HTMLLinkElement).rel?.toLowerCase().includes('stylesheet'))
          ) {
            stylesheetChanged = true;
            continue;
          }

          if (node.tagName === 'SCRIPT' || node.tagName === 'META' || node.tagName === 'TITLE') {
            continue;
          }

          addedCount += 1;
          if (this.pendingElements.size < MAX_PENDING_NODES) {
            this.pendingElements.add(node);
          }
        }
      }

      if (stylesheetChanged || addedCount >= LARGE_MUTATION_THRESHOLD) {
        this.pendingElements.clear();
        if (this.flushRaf !== null) {
          window.cancelAnimationFrame(this.flushRaf);
          this.flushRaf = null;
        }
        this.scheduleReevaluate();
        return;
      }

      if (this.pendingElements.size > 0) {
        this.scheduleBatchFlush();
      }
    });

    this.domObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  /**
   * Stops heavy content observation while keeping theme-toggle & SPA watchers dormant/ready.
   */
  public stopContentObserver(): void {
    this.domObserver?.disconnect();
    this.domObserver = null;
    this.pendingElements.clear();
    if (this.flushRaf !== null) {
      window.cancelAnimationFrame(this.flushRaf);
      this.flushRaf = null;
    }
  }

  /**
   * Fully disconnects all observers, timers, and SPA history hooks.
   */
  public destroy(): void {
    this.stopContentObserver();
    this.themeObserver?.disconnect();
    this.themeObserver = null;
    if (this.reevaluateTimer !== null) {
      window.clearTimeout(this.reevaluateTimer);
      this.reevaluateTimer = null;
    }
    this.unhookSpaNavigation();
  }

  private scheduleBatchFlush(): void {
    if (this.flushRaf !== null) return;
    this.flushRaf = window.requestAnimationFrame(() => {
      this.flushRaf = null;
      if (this.muted || this.pendingElements.size === 0) {
        this.pendingElements.clear();
        return;
      }
      const batch = Array.from(this.pendingElements);
      this.pendingElements.clear();
      this.callbacks.onSubtreeAdded(batch);
    });
  }

  private scheduleReevaluate(): void {
    if (this.reevaluateTimer !== null) {
      window.clearTimeout(this.reevaluateTimer);
    }
    this.reevaluateTimer = window.setTimeout(() => {
      this.reevaluateTimer = null;
      if (!this.muted) {
        this.callbacks.onReevaluateNeeded();
      }
    }, RE_EVALUATE_DEBOUNCE_MS);
  }

  private scheduleSpaCheck(): void {
    const nextHref = window.location.href;
    if (nextHref === this.lastHref) return;
    this.lastHref = nextHref;
    this.scheduleReevaluate();
  }

  private hookSpaNavigation(): void {
    if (this.spaHooked || typeof window === 'undefined' || !window.history) return;
    this.spaHooked = true;

    this.origPushState = window.history.pushState.bind(window.history);
    this.origReplaceState = window.history.replaceState.bind(window.history);

    window.history.pushState = (...args: Parameters<History['pushState']>) => {
      this.origPushState?.(...args);
      this.scheduleSpaCheck();
    };
    window.history.replaceState = (...args: Parameters<History['replaceState']>) => {
      this.origReplaceState?.(...args);
      this.scheduleSpaCheck();
    };

    window.addEventListener('popstate', this.handlePopState);
    window.addEventListener('hashchange', this.handleHashChange);
  }

  private unhookSpaNavigation(): void {
    if (!this.spaHooked || typeof window === 'undefined') return;
    if (this.origPushState) {
      window.history.pushState = this.origPushState;
      this.origPushState = null;
    }
    if (this.origReplaceState) {
      window.history.replaceState = this.origReplaceState;
      this.origReplaceState = null;
    }
    window.removeEventListener('popstate', this.handlePopState);
    window.removeEventListener('hashchange', this.handleHashChange);
    this.spaHooked = false;
  }
}

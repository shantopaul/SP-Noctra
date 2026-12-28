import { findMatchingAdapter } from '../adapters/registry';
import type { SiteAdapter } from '../adapters/types';
import { getRelativeLuminance } from '../shared/color/contrast';
import { rgbaToCss } from '../shared/color/convert';
import { transformGradientValue, transformShadowValue } from '../shared/color/gradient';
import { parseColor } from '../shared/color/parse';
import {
  applyComfortToPalette,
  clearColorTransformCache,
  transformColor,
} from '../shared/color/transform';
import { isExtensionMessage } from '../shared/messages';
import { isScheduleActive } from '../shared/schedule';
import { createDefaultSettings, mergeEffectiveComfort } from '../shared/schema';
import { loadSettings, updateOriginCacheEntry } from '../shared/storage';
import { getTheme } from '../shared/themes';
import type {
  DetectionResult,
  IconState,
  Settings,
  TabEngineState,
  ThemePalette,
} from '../shared/types';
import { isRestrictedUrl, isSensitiveIframeUrl, normalizeOrigin } from '../shared/url';
import { buildCssVarOverrideCss, collectRootCssVariables } from './css-vars';
import { detectDocumentTheme } from './detector';
import { applyMediaGuards, clearMediaMarkers } from './media-guard';
import { NoctraObserver } from './observer';
import { clearRegionMarkers, markMixedRegions, REGION_ATTR } from './region-classifier';
import { ShadowIframeManager } from './shadow-iframe';
import {
  ACTIVE_ATTR,
  BG_IMAGE_ATTR,
  generateThemeCss,
  QR_ATTR,
  type TransformMode,
} from './style-generator';

const EARLY_STYLE_ID = 'sp-noctra-early-style';
const EARLY_ATTR = 'data-sp-noctra-early';
const BASE_STYLE_ID = 'sp-noctra-base-style';
const VARS_STYLE_ID = 'sp-noctra-vars-style';
const ADAPTER_STYLE_ID = 'sp-noctra-adapter-style';

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'META',
  'LINK',
  'HEAD',
  'TITLE',
  'NOSCRIPT',
  'BR',
  'WBR',
  'IMG',
  'VIDEO',
  'AUDIO',
  'PICTURE',
  'CANVAS',
  'SOURCE',
  'TRACK',
]);

const ELEVATED_TAGS = new Set(['DIALOG', 'MENU']);
const ELEVATED_ROLES = new Set(['dialog', 'alertdialog', 'menu', 'listbox', 'tooltip', 'popover']);

const FRAME_BUDGET_MS = 8;

interface SavedStyleState {
  hadStyleAttr: boolean;
  styleText: string;
}

class NoctraEngine {
  private settings: Settings = createDefaultSettings();
  private origin: string | null = null;
  private isActive = false;
  private lastDetection: DetectionResult | null = null;
  private lastPalette: ThemePalette | null = null;
  private statusMessage = '';
  private savedInlineStyles = new Map<HTMLElement, SavedStyleState>();
  private transformQueue: Element[] = [];
  private transformQueueSet = new Set<Element>();
  private rafHandle: number | null = null;
  private mediaQuery: MediaQueryList | null = null;
  private generation = 0;
  private observer: NoctraObserver;
  private shadowIframe = new ShadowIframeManager();
  private adapter: SiteAdapter | null = null;

  constructor() {
    this.origin = normalizeOrigin(window.location.href);
    this.adapter = findMatchingAdapter(window.location.href);
    this.observer = new NoctraObserver({
      onSubtreeAdded: (roots) => this.handleDynamicSubtrees(roots),
      onReevaluateNeeded: () => void this.evaluate(),
    });
  }

  public async start(): Promise<void> {
    if (!this.origin) return;
    if (isRestrictedUrl(window.location.href)) return;
    if (window !== window.top && isSensitiveIframeUrl(window.location.href)) return;

    this.settings = await loadSettings();
    this.registerListeners();
    this.observer.startGlobalWatchers();

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => void this.evaluate(), { once: true });
    } else {
      await this.evaluate();
    }
  }

  public getTabState(): TabEngineState {
    const rule = this.origin ? this.settings.siteRules[this.origin] : undefined;
    const effectiveThemeId = rule?.themeId ?? this.settings.themeId;
    const effectiveComfort = mergeEffectiveComfort(this.settings.comfort, rule?.comfort);
    const effectiveMode = rule?.mode ?? this.settings.globalMode;

    let iconState: IconState = 'inactive';
    if (rule?.mode === 'never' || this.settings.globalMode === 'off') {
      iconState = 'disabled';
    } else if (this.isActive) {
      iconState = 'active';
    }

    return {
      origin: this.origin,
      restricted: false,
      active: this.isActive,
      effectiveMode,
      siteRuleMode: rule?.mode ?? null,
      themeId: effectiveThemeId,
      comfort: effectiveComfort,
      detected: this.lastDetection?.classification ?? null,
      confidence: this.lastDetection?.confidence ?? null,
      lowConfidence: this.lastDetection?.lowConfidence ?? false,
      statusMessage: this.statusMessage,
      iconState,
    };
  }

  private removeEarlyLayer(): void {
    document.documentElement?.removeAttribute(EARLY_ATTR);
    document.getElementById(EARLY_STYLE_ID)?.remove();
  }

  private shouldRunInCurrentMode(scheduleActiveOverride?: boolean): {
    run: boolean;
    forceAlways: boolean;
    reason: string;
  } {
    const rule = this.origin ? this.settings.siteRules[this.origin] : undefined;

    // Per-site rules always take precedence over the global mode.
    if (rule?.mode === 'never') {
      return { run: false, forceAlways: false, reason: 'Disabled for this site' };
    }
    if (rule?.mode === 'always') {
      return { run: true, forceAlways: true, reason: 'Always dark for this site' };
    }

    const mode = this.settings.globalMode;
    if (mode === 'off') {
      return { run: false, forceAlways: false, reason: 'SP Noctra is off globally' };
    }
    if (mode === 'always') {
      return { run: true, forceAlways: true, reason: 'Always dark mode active' };
    }
    if (mode === 'system') {
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (!prefersDark) {
        return { run: false, forceAlways: false, reason: 'System is light — paused' };
      }
      return { run: true, forceAlways: false, reason: 'System is dark — active' };
    }
    if (mode === 'schedule') {
      const active = scheduleActiveOverride ?? isScheduleActive(this.settings.schedule);
      if (!active) {
        return { run: false, forceAlways: false, reason: 'Outside scheduled hours' };
      }
      return { run: true, forceAlways: false, reason: 'Inside scheduled hours' };
    }

    return { run: true, forceAlways: false, reason: '' };
  }

  public async evaluate(scheduleActiveOverride?: boolean): Promise<void> {
    if (!this.origin || !document.documentElement) return;
    const runToken = ++this.generation;

    const modeDecision = this.shouldRunInCurrentMode(scheduleActiveOverride);
    if (!modeDecision.run) {
      this.teardown();
      this.removeEarlyLayer();
      this.statusMessage = modeDecision.reason;
      this.reportState();
      return;
    }

    // Temporarily lift our own markers if re-evaluating so detection reads the site's true colors.
    const wasActive = this.isActive;
    if (wasActive) {
      this.teardown();
    }

    // Temporarily disable early provisional layer synchronously so detection reads the site's
    // true computed colors without yielding a frame (zero white flash).
    const earlyStyle = document.getElementById(EARLY_STYLE_ID) as HTMLStyleElement | null;
    if (earlyStyle) {
      earlyStyle.disabled = true;
    }

    let detection: DetectionResult;
    try {
      detection = detectDocumentTheme(document);
    } finally {
      if (earlyStyle && earlyStyle.isConnected) {
        earlyStyle.disabled = false;
      }
    }
    if (runToken !== this.generation) return;
    this.lastDetection = detection;

    // Cache detection result for instant zero-white-flash decisions on repeat visits.
    void updateOriginCacheEntry(this.origin, detection.classification, detection.confidence);

    if (detection.classification === 'dark' && !modeDecision.forceAlways) {
      this.removeEarlyLayer();
      this.isActive = false;
      this.statusMessage = detection.reason;
      this.reportState();
      return;
    }

    const rule = this.settings.siteRules[this.origin];
    const themeId = rule?.themeId ?? this.settings.themeId;
    const comfort = mergeEffectiveComfort(this.settings.comfort, rule?.comfort);
    const palette = applyComfortToPalette(getTheme(themeId), comfort);
    this.lastPalette = palette;

    let transformMode: TransformMode;
    if (this.adapter?.preferredMode) {
      transformMode = this.adapter.preferredMode;
    } else if (modeDecision.forceAlways) {
      transformMode = 'full';
    } else if (detection.classification === 'mixed') {
      transformMode = 'mixed';
    } else if (detection.lowConfidence) {
      transformMode = 'conservative';
    } else {
      transformMode = 'full';
    }

    // 1–5. Atomically apply stylesheets, markers, media guards, shadow/iframe sheets without self-triggering observer.
    let baseCss = '';
    this.observer.runMuted(() => {
      baseCss = this.injectBaseStyle(transformMode, palette, comfort.dimMedia);
      this.injectVarsStyle(transformMode, palette);
      this.injectAdapterStyle(palette);
      this.shadowIframe.syncDocumentConstructableSheet(document, baseCss);
      document.documentElement.setAttribute(ACTIVE_ATTR, transformMode);
      this.removeEarlyLayer();

      if (transformMode === 'mixed') {
        markMixedRegions(document);
      }

      applyMediaGuards(document);
      this.shadowIframe.apply(document, palette, comfort.dimMedia);
    });

    // 6. Start budgeted observer for dynamic content / SPAs / newly mounted modals & frames.
    this.observer.startContentObserver();

    // 7. Progressively transform elements with explicit light backgrounds/text/borders/shadows.
    if (transformMode !== 'conservative') {
      this.scheduleElementTransform(document.body, palette, transformMode, runToken);
    }

    this.isActive = true;
    this.statusMessage = modeDecision.forceAlways ? modeDecision.reason : detection.reason;
    this.reportState();
  }

  public getCurrentPalette(): ThemePalette | null {
    return this.lastPalette;
  }

  public transformSubtree(root: Element): void {
    if (!this.isActive || !this.lastPalette) return;
    const mode = document.documentElement.getAttribute(ACTIVE_ATTR) as TransformMode | null;
    if (!mode) return;
    const rule = this.origin ? this.settings.siteRules[this.origin] : undefined;
    const dimMedia = mergeEffectiveComfort(this.settings.comfort, rule?.comfort).dimMedia;

    this.observer.runMuted(() => {
      applyMediaGuards(root);
      this.shadowIframe.apply(root, this.lastPalette!, dimMedia);
    });
    if (mode !== 'conservative') {
      this.scheduleElementTransform(root, this.lastPalette, mode, this.generation);
    }
  }

  private handleDynamicSubtrees(roots: Element[]): void {
    if (!this.isActive || !this.lastPalette) return;
    const mode = document.documentElement.getAttribute(ACTIVE_ATTR) as TransformMode | null;
    if (!mode) return;
    const rule = this.origin ? this.settings.siteRules[this.origin] : undefined;
    const dimMedia = mergeEffectiveComfort(this.settings.comfort, rule?.comfort).dimMedia;

    this.observer.runMuted(() => {
      for (const root of roots) {
        if (!root.isConnected) continue;
        if (mode === 'mixed') {
          markMixedRegions(document);
        }
        applyMediaGuards(root);
        this.shadowIframe.apply(root, this.lastPalette!, dimMedia);
      }
    });

    if (mode !== 'conservative') {
      const connected = roots.filter((r) => r.isConnected);
      if (connected.length > 0) {
        this.scheduleElementTransform(connected, this.lastPalette, mode, this.generation);
      }
    }
  }

  private injectBaseStyle(mode: TransformMode, palette: ThemePalette, dimMedia: number): string {
    const css = generateThemeCss({ mode, palette, dimMediaPercent: dimMedia });
    let el = document.getElementById(BASE_STYLE_ID) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement('style');
      el.id = BASE_STYLE_ID;
      el.setAttribute('data-sp-noctra', 'base');
      (document.head ?? document.documentElement).appendChild(el);
    }
    el.textContent = css;
    return css;
  }

  private injectVarsStyle(mode: TransformMode, palette: ThemePalette): void {
    const vars = collectRootCssVariables(document);
    const scope =
      mode === 'mixed'
        ? `html[${ACTIVE_ATTR}="mixed"] [${REGION_ATTR}="light"]`
        : `html[${ACTIVE_ATTR}="${mode}"]`;
    const css = buildCssVarOverrideCss(vars, palette, scope);
    const existing = document.getElementById(VARS_STYLE_ID) as HTMLStyleElement | null;

    if (!css) {
      existing?.remove();
      return;
    }

    const el = existing ?? document.createElement('style');
    el.id = VARS_STYLE_ID;
    el.setAttribute('data-sp-noctra', 'vars');
    el.textContent = css;
    if (!existing) {
      (document.head ?? document.documentElement).appendChild(el);
    }
  }

  private injectAdapterStyle(palette: ThemePalette): void {
    const existing = document.getElementById(ADAPTER_STYLE_ID) as HTMLStyleElement | null;
    const extraCss = this.adapter?.getExtraCss?.(palette);
    if (!extraCss) {
      existing?.remove();
      return;
    }

    const wrapped = [
      '@media not print {',
      '  @media not (forced-colors: active) {',
      extraCss,
      '  }',
      '}',
    ].join('\n');

    const el = existing ?? document.createElement('style');
    el.id = ADAPTER_STYLE_ID;
    el.setAttribute('data-sp-noctra', 'adapter');
    el.textContent = wrapped;
    if (!existing) {
      (document.head ?? document.documentElement).appendChild(el);
    }
  }

  private isInsideProtectedAdapterSubtree(el: Element): boolean {
    const selectors = this.adapter?.protectedSelectors;
    if (!selectors || selectors.length === 0) return false;
    return selectors.some((sel) => {
      try {
        return el.closest(sel) !== null;
      } catch {
        return false;
      }
    });
  }

  private saveInlineStyle(el: HTMLElement): void {
    if (this.savedInlineStyles.has(el)) return;
    this.savedInlineStyles.set(el, {
      hadStyleAttr: el.hasAttribute('style'),
      styleText: el.getAttribute('style') ?? '',
    });
  }

  private scheduleElementTransform(
    roots: Element | Element[] | null,
    palette: ThemePalette,
    mode: TransformMode,
    runToken: number,
  ): void {
    if (!roots) return;
    const list = Array.isArray(roots) ? roots : [roots];

    for (const root of list) {
      if (!root || this.transformQueueSet.has(root)) continue;
      this.transformQueueSet.add(root);
      this.transformQueue.push(root);
    }

    if (this.transformQueue.length === 0 || this.rafHandle !== null) return;

    const processBatch = () => {
      if (runToken !== this.generation || !this.isActive) {
        this.rafHandle = null;
        return;
      }
      const start = performance.now();
      const win = window;

      while (this.transformQueue.length > 0 && performance.now() - start < FRAME_BUDGET_MS) {
        const el = this.transformQueue.shift();
        if (!el) continue;
        this.transformQueueSet.delete(el);
        if (SKIP_TAGS.has(el.tagName)) continue;
        if (el.hasAttribute('data-sp-noctra') || el.hasAttribute(QR_ATTR)) continue;

        // Mixed-page safeguard: leave already-dark regions completely untouched.
        if (mode === 'mixed' && el.getAttribute(REGION_ATTR) === 'dark') {
          continue;
        }

        // Adapter safeguard: preserve canvas editors, map panes, and protected widgets.
        if (this.isInsideProtectedAdapterSubtree(el)) {
          continue;
        }

        if (el instanceof HTMLElement) {
          this.transformElement(el, win, palette, mode);
        }

        for (const child of Array.from(el.children)) {
          if (!SKIP_TAGS.has(child.tagName) && !this.transformQueueSet.has(child)) {
            this.transformQueueSet.add(child);
            this.transformQueue.push(child);
          }
        }
      }

      if (this.transformQueue.length > 0) {
        this.rafHandle = window.requestAnimationFrame(processBatch);
      } else {
        this.rafHandle = null;
      }
    };

    this.rafHandle = window.requestAnimationFrame(processBatch);
  }

  private transformElement(
    el: HTMLElement,
    win: Window,
    palette: ThemePalette,
    mode: TransformMode,
  ): void {
    if (mode === 'mixed' && !el.closest(`[${REGION_ATTR}="light"]`)) return;

    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return;

    const isElevated =
      ELEVATED_TAGS.has(el.tagName) ||
      ELEVATED_ROLES.has(el.getAttribute('role') ?? '') ||
      style.position === 'fixed' ||
      style.position === 'sticky';

    let modified = false;
    const nextBg = () => {
      if (!modified) {
        this.saveInlineStyle(el);
        modified = true;
      }
    };

    // Background color (skip containers with background images so photos remain visible).
    if (!el.hasAttribute(BG_IMAGE_ATTR)) {
      const bgParsed = parseColor(style.backgroundColor);
      if (bgParsed && bgParsed.a >= 0.08) {
        const bgLum = getRelativeLuminance(bgParsed);
        if (bgLum >= 0.42) {
          const role = isElevated ? 'elevated' : el === document.body ? 'background' : 'surface';
          const mapped = transformColor(bgParsed, role, palette);
          nextBg();
          el.style.setProperty('background-color', rgbaToCss(mapped), 'important');
        }
      }

      // Gradient backgrounds (transform each stop without destroying layout direction).
      if (style.backgroundImage && style.backgroundImage.includes('gradient(')) {
        const nextGrad = transformGradientValue(style.backgroundImage, palette);
        if (nextGrad !== style.backgroundImage) {
          nextBg();
          el.style.setProperty('background-image', nextGrad, 'important');
        }
      }
    }

    // Text color (ensure readable contrast against dark surfaces).
    const fgParsed = parseColor(style.color);
    if (fgParsed && fgParsed.a >= 0.25 && getRelativeLuminance(fgParsed) < 0.35) {
      const backdrop = parseColor(palette.surface) ?? { r: 17, g: 24, b: 32, a: 1 };
      const mappedText = transformColor(fgParsed, 'text', palette, backdrop);
      nextBg();
      el.style.setProperty('color', rgbaToCss(mappedText), 'important');
    }

    // Borders (soften bright harsh borders).
    const borderTopWidth = parseFloat(style.borderTopWidth);
    if (borderTopWidth > 0) {
      const borderColor = parseColor(style.borderTopColor);
      if (borderColor && borderColor.a >= 0.1 && getRelativeLuminance(borderColor) >= 0.45) {
        const mappedBorder = transformColor(borderColor, 'border', palette);
        nextBg();
        el.style.setProperty('border-color', rgbaToCss(mappedBorder));
      }
    }

    // Shadows (soften light-mode drop shadows for dark layers).
    if (style.boxShadow && style.boxShadow !== 'none') {
      const nextShadow = transformShadowValue(style.boxShadow, 'box');
      if (nextShadow !== style.boxShadow) {
        nextBg();
        el.style.setProperty('box-shadow', nextShadow);
      }
    }
  }

  /**
   * Completely reverses every style, attribute, marker, observer, shadow sheet, and inline override without page reload.
   */
  public teardown(): void {
    this.generation += 1;
    this.observer.stopContentObserver();
    if (this.rafHandle !== null) {
      window.cancelAnimationFrame(this.rafHandle);
      this.rafHandle = null;
    }
    this.transformQueue.length = 0;
    this.transformQueueSet.clear();

    this.observer.runMuted(() => {
      for (const [el, saved] of this.savedInlineStyles) {
        if (saved.hadStyleAttr) {
          el.setAttribute('style', saved.styleText);
        } else {
          el.removeAttribute('style');
        }
      }
      this.savedInlineStyles.clear();

      clearRegionMarkers(document);
      clearMediaMarkers(document);
      this.shadowIframe.teardown(document);
      clearColorTransformCache();

      document.getElementById(BASE_STYLE_ID)?.remove();
      document.getElementById(VARS_STYLE_ID)?.remove();
      document.getElementById(ADAPTER_STYLE_ID)?.remove();
      document.documentElement?.removeAttribute(ACTIVE_ATTR);
    });

    this.isActive = false;
  }

  private reportState(): void {
    if (!this.origin || !this.lastDetection) return;
    try {
      chrome.runtime
        .sendMessage({
          type: 'SPN_REPORT_DETECTION',
          origin: this.origin,
          detected: this.lastDetection.classification,
          confidence: this.lastDetection.confidence,
          lowConfidence: this.lastDetection.lowConfidence,
          active: this.isActive,
          statusMessage: this.statusMessage,
        })
        .catch(() => {
          // Popup/background may not be listening; safe to ignore.
        });
    } catch {
      // Extension context may have been reloaded/invalidated.
    }
  }

  private registerListeners(): void {
    try {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (!isExtensionMessage(message)) return false;

        if (message.type === 'SPN_QUERY_ENGINE_STATE') {
          sendResponse({ ok: true, tabState: this.getTabState() });
          return false;
        }

        if (message.type === 'SPN_APPLY_STATE') {
          this.settings = message.settings;
          void this.evaluate(message.scheduleActive).then(() => {
            sendResponse({ ok: true, tabState: this.getTabState() });
          });
          return true;
        }

        return false;
      });
    } catch {
      // Ignore invalidated extension context.
    }

    // Handle bfcache navigation restores cleanly.
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        this.observer.startGlobalWatchers();
        void this.evaluate();
      }
    });

    // Cleanly release observers/SPA hooks when page unloads (prevents leaks).
    window.addEventListener('pagehide', (event) => {
      if (!event.persisted) {
        this.observer.destroy();
      } else {
        this.observer.stopContentObserver();
      }
    });

    // React live to OS theme switches when in System mode.
    if (typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.mediaQuery.addEventListener('change', () => {
        if (this.settings.globalMode === 'system') {
          void this.evaluate();
        }
      });
    }
  }
}

const engine = new NoctraEngine();
void engine.start();

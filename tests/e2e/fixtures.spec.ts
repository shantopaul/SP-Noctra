import { expect, test } from '@playwright/test';
import { getRelativeLuminance } from '../../src/shared/color/contrast';
import { parseColor } from '../../src/shared/color/parse';
import {
  launchExtensionContext,
  measureCssContrast,
  startFixtureServer,
  type ExtensionContext,
  type FixtureServer,
} from './helpers';

let server: FixtureServer;
let ext: ExtensionContext;

test.beforeAll(async () => {
  server = await startFixtureServer();
  ext = await launchExtensionContext();
});

test.afterAll(async () => {
  await ext?.close();
  await server?.close();
});

test('pure light page gets zero-flash layered dark mode with WCAG contrast', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/light.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await page.waitForTimeout(150);

  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const main = getComputedStyle(document.querySelector('main')!);
    const h1 = getComputedStyle(document.querySelector('h1')!);
    return {
      bodyBg: body.backgroundColor,
      bodyFilter: body.filter,
      htmlFilter: getComputedStyle(document.documentElement).filter,
      mainBg: main.backgroundColor,
      h1Color: h1.color,
    };
  });

  // Zero filter on html/body
  expect(styles.htmlFilter).toBe('none');
  expect(styles.bodyFilter).toBe('none');

  // Dark layered backgrounds
  expect(getRelativeLuminance(parseColor(styles.bodyBg)!)).toBeLessThan(0.06);
  expect(getRelativeLuminance(parseColor(styles.mainBg)!)).toBeLessThan(0.1);

  // Contrast passes WCAG AA
  expect(measureCssContrast(styles.h1Color, styles.mainBg)).toBeGreaterThanOrEqual(4.5);

  await page.close();
});

test('already-dark page is left completely untouched in Auto mode', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/dark.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);

  const state = await page.evaluate(() => ({
    activeAttr: document.documentElement.getAttribute('data-sp-noctra-active'),
    earlyAttr: document.documentElement.getAttribute('data-sp-noctra-early'),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    baseStylePresent: Boolean(document.getElementById('sp-noctra-base-style')),
  }));

  expect(state.activeAttr).toBeNull();
  expect(state.earlyAttr).toBeNull();
  expect(state.baseStylePresent).toBe(false);
  expect(state.bodyBg).toBe('rgb(13, 17, 23)');

  await page.close();
});

test('mixed page converts only light sections while preserving dark header', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/mixed.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-sp-noctra-active="mixed"]', { timeout: 5_000 });
  await page.waitForTimeout(200);

  const mixed = await page.evaluate(() => {
    const header = document.getElementById('dark-header')!;
    const main = document.getElementById('light-main')!;
    return {
      headerRegion: header.getAttribute('data-sp-noctra-region'),
      mainRegion: main.getAttribute('data-sp-noctra-region'),
      headerBg: getComputedStyle(header).backgroundColor,
      mainBg: getComputedStyle(main).backgroundColor,
    };
  });

  expect(mixed.headerRegion).toBe('dark');
  expect(mixed.mainRegion).toBe('light');
  expect(mixed.headerBg).toBe('rgb(15, 23, 42)');
  expect(getRelativeLuminance(parseColor(mixed.mainBg)!)).toBeLessThan(0.1);

  await page.close();
});

test('rich UI protects images, multi-color logos, rescues monochrome logo & QR plate', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/rich-ui.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await page.waitForTimeout(200);

  const rich = await page.evaluate(() => ({
    photoFilter: getComputedStyle(document.getElementById('sample-photo')!).filter,
    monoLogoAttr: document.getElementById('mono-logo')!.getAttribute('data-sp-noctra-logo'),
    colorLogoAttr: document.getElementById('color-logo')!.getAttribute('data-sp-noctra-logo'),
    qrAttr: document.getElementById('sample-qr')!.getAttribute('data-sp-noctra-qr'),
    qrBg: getComputedStyle(document.getElementById('sample-qr')!).backgroundColor,
    inputScheme: getComputedStyle(document.querySelector('input')!).colorScheme,
  }));

  expect(rich.photoFilter).not.toContain('invert');
  expect(rich.monoLogoAttr).toBe('glyph');
  expect(rich.colorLogoAttr).toBeNull();
  expect(rich.qrAttr).toBe('plate');
  expect(rich.qrBg).toBe('rgb(255, 255, 255)');
  expect(rich.inputScheme).toContain('dark');

  await page.close();
});

test('dynamic SPA content, open Shadow DOM, and same-origin iframes are themed', async () => {
  // SPA dynamic insertion
  const spaPage = await ext.context.newPage();
  await spaPage.goto(`${server.baseUrl}/spa-dynamic.html`, { waitUntil: 'networkidle' });
  await spaPage.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await spaPage.click('#add-item');
  await spaPage.waitForTimeout(350);
  const dynamicBg = await spaPage.evaluate(
    () => getComputedStyle(document.querySelector('.dynamic-card')!).backgroundColor,
  );
  expect(getRelativeLuminance(parseColor(dynamicBg)!)).toBeLessThan(0.15);
  await spaPage.close();

  // Open Shadow DOM + adoptedStyleSheets
  const shadowPage = await ext.context.newPage();
  await shadowPage.goto(`${server.baseUrl}/shadow-dom.html`, { waitUntil: 'networkidle' });
  await shadowPage.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await shadowPage.waitForTimeout(200);
  const shadowSheets = await shadowPage.evaluate(() => {
    const sr = document.getElementById('host')!.shadowRoot!;
    return {
      adoptedCount: sr.adoptedStyleSheets.length,
      styleTagCount: sr.querySelectorAll('style[data-sp-noctra="shadow"]').length,
    };
  });
  expect(shadowSheets.adoptedCount + shadowSheets.styleTagCount).toBeGreaterThanOrEqual(2);
  await shadowPage.close();

  // Same-origin iframe
  const iframePage = await ext.context.newPage();
  await iframePage.goto(`${server.baseUrl}/iframe-host.html`, { waitUntil: 'networkidle' });
  await iframePage.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await iframePage.waitForTimeout(250);
  const frameBg = await iframePage.evaluate(() => {
    const frameDoc = (document.getElementById('child-frame') as HTMLIFrameElement).contentDocument!;
    return getComputedStyle(frameDoc.body).backgroundColor;
  });
  expect(getRelativeLuminance(parseColor(frameBg)!)).toBeLessThan(0.1);
  await iframePage.close();
});

test('CSS variables and gradients/overlays transform without breaking sticky layout', async () => {
  const varsPage = await ext.context.newPage();
  await varsPage.goto(`${server.baseUrl}/css-vars.html`, { waitUntil: 'networkidle' });
  await varsPage.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await varsPage.waitForTimeout(200);
  const hasVarsStyle = await varsPage.evaluate(() =>
    Boolean(document.getElementById('sp-noctra-vars-style')),
  );
  expect(hasVarsStyle).toBe(true);
  await varsPage.close();

  const gradPage = await ext.context.newPage();
  await gradPage.goto(`${server.baseUrl}/gradients-overlays.html`, { waitUntil: 'networkidle' });
  await gradPage.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });
  await gradPage.waitForTimeout(200);
  const gradInfo = await gradPage.evaluate(() => ({
    bodyBgImg: getComputedStyle(document.body).backgroundImage,
    headerPos: getComputedStyle(document.querySelector('header')!).position,
    headerBg: getComputedStyle(document.querySelector('header')!).backgroundColor,
  }));
  expect(gradInfo.bodyBgImg).toContain('linear-gradient');
  expect(gradInfo.bodyBgImg).not.toContain('rgb(255, 255, 255)');
  expect(gradInfo.headerPos).toBe('sticky');
  expect(getRelativeLuminance(parseColor(gradInfo.headerBg)!)).toBeLessThan(0.15);
  await gradPage.close();
});

test('multiple simultaneous dynamic sibling cards all transform with readable contrast', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/spa-dynamic.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });

  await page.evaluate(() => {
    const feed = document.getElementById('feed')!;
    const makeCard = (id: string, bg: string, fg: string, text: string) => {
      const el = document.createElement('div');
      el.id = id;
      el.setAttribute('style', `background-color: ${bg} !important; color: ${fg}; padding: 12px;`);
      el.textContent = text;
      return el;
    };
    feed.appendChild(makeCard('dyn-header', '#ffffff', '#111827', 'Confirm email header'));
    feed.appendChild(makeCard('dyn-badge', '#dcfce7', '#047857', '278662'));
    feed.appendChild(makeCard('dyn-body', '#ffffff', '#1f2937', 'Message body content'));
  });

  await page.waitForTimeout(350);

  const results = await page.evaluate(() =>
    ['dyn-header', 'dyn-badge', 'dyn-body'].map((id) => {
      const el = document.getElementById(id)!;
      const cs = getComputedStyle(el);
      return { id, bg: cs.backgroundColor, color: cs.color };
    }),
  );

  for (const r of results) {
    expect(getRelativeLuminance(parseColor(r.bg)!), `${r.id} bg ${r.bg}`).toBeLessThan(0.15);
    expect(measureCssContrast(r.color, r.bg), `${r.id} contrast`).toBeGreaterThanOrEqual(4.5);
  }

  await page.close();
});

test('popup fits cleanly without vertical scrollbar', async () => {
  const popupPage = await ext.context.newPage();
  await popupPage.goto(`chrome-extension://${ext.extensionId}/popup/popup.html`, {
    waitUntil: 'networkidle',
  });
  await popupPage.waitForTimeout(150);

  const height = await popupPage.evaluate(
    () => document.querySelector('.popup')!.getBoundingClientRect().height,
  );
  expect(height).toBeLessThanOrEqual(590);
  await popupPage.close();
});

test('toggling site off restores exact original page styles without reload', async () => {
  const page = await ext.context.newPage();
  await page.goto(`${server.baseUrl}/light.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('html[data-sp-noctra-active="full"]', { timeout: 5_000 });

  // Send SPN_SET_SITE_MODE = never via the extension's background service worker.
  const origin = new URL(server.baseUrl).origin;
  await ext.serviceWorker.evaluate(async (targetOrigin) => {
    const raw = await chrome.storage.local.get('spNoctraSettingsFallback');
    const current = (raw['spNoctraSettingsFallback'] as Record<string, unknown>) ?? {
      schemaVersion: 1,
      globalMode: 'auto',
      schedule: { start: '19:00', end: '07:00' },
      themeId: 'midnight',
      comfort: { brightness: 100, contrast: 100, warmth: 0, dimMedia: 10 },
      siteRules: {},
    };
    const next = {
      ...current,
      siteRules: {
        ...((current['siteRules'] as Record<string, unknown>) ?? {}),
        [targetOrigin]: { origin: targetOrigin, mode: 'never', updatedAt: Date.now() },
      },
    };
    await chrome.storage.local.set({ spNoctraSettingsFallback: next });
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (typeof tab.id === 'number') {
        await chrome.tabs
          .sendMessage(tab.id, { type: 'SPN_APPLY_STATE', settings: next, scheduleActive: false })
          .catch(() => {});
      }
    }
  }, origin);

  await page.waitForTimeout(250);
  const restored = await page.evaluate(() => ({
    activeAttr: document.documentElement.getAttribute('data-sp-noctra-active'),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    baseStyleExists: Boolean(document.getElementById('sp-noctra-base-style')),
  }));

  expect(restored.activeAttr).toBeNull();
  expect(restored.baseStyleExists).toBe(false);
  expect(restored.bodyBg).toBe('rgb(255, 255, 255)');

  // Clean up test rule so popup/other tests aren't affected.
  await ext.serviceWorker.evaluate(async () => {
    await chrome.storage.local.remove(['spNoctraSettingsFallback', 'spNoctraCache']);
    await chrome.storage.sync.remove(['spNoctraSettings']);
  });
  await page.close();
});

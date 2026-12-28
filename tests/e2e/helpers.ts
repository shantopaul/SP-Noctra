import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { chromium, type BrowserContext, type Worker } from '@playwright/test';
import { getContrastRatio } from '../../src/shared/color/contrast';
import { parseColor } from '../../src/shared/color/parse';

export const DIST_DIR = resolve(import.meta.dirname, '../../dist');
export const FIXTURES_DIR = resolve(import.meta.dirname, '../fixtures');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export interface FixtureServer {
  baseUrl: string;
  close: () => Promise<void>;
}

export async function startFixtureServer(): Promise<FixtureServer> {
  const server: Server = createServer((req, res) => {
    const cleanPath = (req.url ?? '/').split('?')[0] ?? '/';
    const fileName = cleanPath === '/' ? 'light.html' : cleanPath.replace(/^\/+/, '');
    const filePath = join(FIXTURES_DIR, fileName);

    try {
      const content = readFileSync(filePath);
      const mime = MIME[extname(filePath)] ?? 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime });
      res.end(content);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  await new Promise<void>((resolvePromise) => {
    server.listen(0, '127.0.0.1', resolvePromise);
  });

  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind fixture server');
  }

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolvePromise, rejectPromise) => {
        server.close((err) => (err ? rejectPromise(err) : resolvePromise()));
      }),
  };
}

export interface ExtensionContext {
  context: BrowserContext;
  extensionId: string;
  serviceWorker: Worker;
  close: () => Promise<void>;
}

function findCachedChromium(): string | undefined {
  const defaultPath = chromium.executablePath();
  if (existsSync(defaultPath)) return undefined;

  const cacheRoot =
    process.platform === 'win32'
      ? join(process.env['LOCALAPPDATA'] ?? '', 'ms-playwright')
      : join(process.env['HOME'] ?? '', '.cache', 'ms-playwright');

  if (!existsSync(cacheRoot)) return undefined;
  const dirs = readdirSync(cacheRoot)
    .filter((d) => d.startsWith('chromium-'))
    .sort()
    .reverse();

  for (const dir of dirs) {
    const candidates = [
      join(cacheRoot, dir, 'chrome-win64', 'chrome.exe'),
      join(cacheRoot, dir, 'chrome-linux', 'chrome'),
      join(cacheRoot, dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

export async function launchExtensionContext(): Promise<ExtensionContext> {
  const userDataDir = mkdtempSync(join(tmpdir(), 'sp-noctra-e2e-'));
  const executablePath = findCachedChromium();
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: executablePath ? undefined : 'chromium',
    executablePath,
    headless: true,
    args: [`--disable-extensions-except=${DIST_DIR}`, `--load-extension=${DIST_DIR}`],
  });

  let serviceWorker = context.serviceWorkers()[0];
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent('serviceworker', { timeout: 10_000 });
  }

  const extensionId = serviceWorker.url().split('/')[2] ?? '';

  return {
    context,
    extensionId,
    serviceWorker,
    close: async () => {
      await context.close();
      rmSync(userDataDir, { recursive: true, force: true });
    },
  };
}

export function measureCssContrast(fgCss: string, bgCss: string): number {
  const fg = parseColor(fgCss);
  const bg = parseColor(bgCss);
  if (!fg || !bg) return 0;
  return getContrastRatio(fg, bg);
}

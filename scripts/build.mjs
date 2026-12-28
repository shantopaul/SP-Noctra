import { cpSync, existsSync, mkdirSync, rmSync, watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = resolve(ROOT, 'dist');
const isWatch = process.argv.includes('--watch');
const mode = isWatch ? 'development' : 'production';

function copyStaticAssets() {
  cpSync(resolve(ROOT, 'manifest.json'), resolve(DIST_DIR, 'manifest.json'));
  cpSync(resolve(ROOT, '_locales'), resolve(DIST_DIR, '_locales'), { recursive: true });

  const iconsSrc = resolve(ROOT, 'assets/icons/generated');
  const iconsDest = resolve(DIST_DIR, 'icons');
  if (!existsSync(iconsSrc)) {
    throw new Error('Generated icons not found. Run "npm run icons" first.');
  }
  mkdirSync(iconsDest, { recursive: true });
  cpSync(iconsSrc, iconsDest, { recursive: true });
}

async function buildContentScript(name, entry) {
  await viteBuild({
    configFile: false,
    root: ROOT,
    mode,
    publicDir: false,
    logLevel: 'warn',
    build: {
      outDir: resolve(DIST_DIR, 'content'),
      emptyOutDir: false,
      minify: !isWatch,
      sourcemap: isWatch ? 'inline' : false,
      target: 'chrome116',
      lib: {
        entry: resolve(ROOT, entry),
        name: `SPNoctra_${name}`,
        formats: ['iife'],
        fileName: () => `${name}.js`,
      },
      rollupOptions: {
        output: {
          extend: true,
        },
      },
    },
  });
}

async function runBuild() {
  const start = Date.now();
  rmSync(DIST_DIR, { recursive: true, force: true });
  mkdirSync(DIST_DIR, { recursive: true });

  // 1. Build UI pages (popup, options) and ES-module service worker via vite.config.ts
  await viteBuild({
    configFile: resolve(ROOT, 'vite.config.ts'),
    mode,
    logLevel: 'warn',
  });

  // 2. Build self-contained classic IIFE content scripts (zero external imports)
  await buildContentScript('early', 'src/content/early.ts');
  await buildContentScript('engine', 'src/content/engine.ts');

  // 3. Copy static MV3 assets
  copyStaticAssets();

  console.log(`SP Noctra built cleanly (${mode}) in ${Date.now() - start}ms -> dist/`);
}

await runBuild();

if (isWatch) {
  console.log('Watching src/, manifest.json, and _locales/ for changes...');
  let timer = null;
  let running = false;
  let pending = false;

  const scheduleRebuild = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      if (running) {
        pending = true;
        return;
      }
      running = true;
      try {
        await runBuild();
      } catch (err) {
        console.error('Rebuild failed:', err);
      } finally {
        running = false;
        if (pending) {
          pending = false;
          scheduleRebuild();
        }
      }
    }, 120);
  };

  for (const target of ['src', '_locales', 'manifest.json']) {
    const full = resolve(ROOT, target);
    if (existsSync(full)) {
      watch(full, { recursive: target !== 'manifest.json' }, scheduleRebuild);
    }
  }
}

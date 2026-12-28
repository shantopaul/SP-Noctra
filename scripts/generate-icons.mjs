import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = resolve(ROOT, 'assets/icons/source');
const OUTPUT_DIR = resolve(ROOT, 'assets/icons/generated');

const VARIANTS = ['active', 'inactive', 'disabled'];
const SIZES = [16, 32, 48, 128];

mkdirSync(OUTPUT_DIR, { recursive: true });

let count = 0;
for (const variant of VARIANTS) {
  const svgPath = resolve(SOURCE_DIR, `noctra-${variant}.svg`);
  const svgContent = readFileSync(svgPath, 'utf8');

  for (const size of SIZES) {
    const resvg = new Resvg(svgContent, {
      fitTo: { mode: 'width', value: size },
      background: 'rgba(0, 0, 0, 0)',
    });
    const rendered = resvg.render();
    const pngData = rendered.asPng();
    const outPath = resolve(OUTPUT_DIR, `${variant}-${size}.png`);
    writeFileSync(outPath, pngData);
    count += 1;
  }
}

console.log(`Generated ${count} PNG icons in ${OUTPUT_DIR}`);

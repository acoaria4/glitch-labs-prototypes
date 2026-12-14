import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { installCodeAsset, products } from '../v5/page-meta.js';
import { html } from './v5-shell.mjs';

const site = new URL('../v5/', import.meta.url);

export function installCodes(id, stores) {
  return stores.map(store => {
    const path = installCodeAsset(id, store);
    const asset = readFileSync(new URL(path, site), 'utf8');
    if (!asset.includes(`data-destination="${html(store.href)}"`)) {
      throw new Error(`Stale QR code for ${id} on ${store.platform}. Run node scripts/v5-install-codes.mjs.`);
    }
    return `
                  <a href="${html(store.href)}" tabindex="0">
                    <span class="handoff-frame"><img src="../../${path}" alt="QR code" width="196" height="196" loading="lazy"></span>
                    <span class="handoff-store">
                      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><use href="../../assets/store-marks.svg#${store.platform.toLowerCase()}"></use></svg>
                      ${html(store.label)} <span aria-hidden="true">↗</span>
                    </span>
                    <span class="handoff-platform">${[store.platform, store.status].filter(Boolean).map(html).join(' · ')}</span>
                  </a>`;
  }).join('');
}

// Regenerate after changing a store URL: node scripts/v5-install-codes.mjs
// Only regeneration needs qrcode-terminal, available locally or bundled with npm.
function writeCodes() {
  const require = createRequire(import.meta.url);
  const encoder = require.resolve('qrcode-terminal/vendor/QRCode', {
    paths: [dirname(fileURLToPath(import.meta.url)), join(dirname(process.execPath), 'node_modules/npm')],
  });
  const QRCode = require(encoder);
  const { M } = require(join(dirname(encoder), 'QRErrorCorrectLevel'));
  mkdirSync(new URL('assets/install-codes/', site), { recursive: true });
  for (const [id, { product }] of Object.entries(products)) {
    for (const store of product.stores) {
      const qr = new QRCode(-1, M);
      qr.addData(store.href);
      qr.make();
      // Each run of dark modules becomes a horizontal line one module thick.
      // Keep an opaque white quiet zone four modules wide on every side.
      const size = qr.getModuleCount() + 8;
      const lines = qr.modules.flatMap((row, y) => {
        const bits = row.map(dark => dark ? '1' : '0').join('');
        return Array.from(bits.matchAll(/1+/g), run => `M${run.index + 4} ${y + 4.5}h${run[0].length}`);
      });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" data-destination="${html(store.href)}">
<rect width="${size}" height="${size}" fill="#fff"/>
<path fill="none" stroke="#000" d="${lines.join('')}"/>
</svg>\n`;
      writeFileSync(new URL(installCodeAsset(id, store), site), svg);
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) writeCodes();

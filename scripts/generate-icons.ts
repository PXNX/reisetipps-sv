/// <reference types="bun" />
/**
 * Renders the small icons from the 512 px master icon:
 * - static/icons/icon-192.png
 * - static/apple-touch-icon.png
 * - static/favicon.png
 * The 512 icon itself is the master (export it from static/icon.svg when the artwork changes) and
 * maskable-512.png keeps its own safe-zone padding, so both are left untouched here.
 * Run after changing the artwork:
 *   bun scripts/generate-icons.ts
 */
import { mkdirSync } from 'node:fs';

mkdirSync('static/icons', { recursive: true });

const master = 'static/icons/icon-512.png';

const targets = [
	{ file: 'static/icons/icon-192.png', size: 192 },
	{ file: 'static/apple-touch-icon.png', size: 180 },
	{ file: 'static/favicon.png', size: 64 }
];

for (const { file, size } of targets) {
	const image = await new Bun.Image(master).resize(size, size).png();
	await image.write(file);
	console.log('wrote', file);
}

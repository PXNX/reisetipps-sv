/// <reference types="bun" />
/**
 * Writes smaller copies of every place photo next to the originals:
 * - static/images/thumbs/…webp  (144 px, for list rows and search results)
 * - static/images/medium/…webp  (900 px wide, for the photo at the top of a place)
 * - static/images/large/…webp   (1600 px wide, for the full-screen gallery; skipped
 *   when the original is already at most 900 px wide, since medium covers it)
 * The originals stay for downloads and postcards. Run after adding photos:
 *   bun scripts/generate-photo-sizes.ts
 */
import { mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';

const source = 'static/images/locations';

function* walk(dir: string): Generator<string> {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) yield* walk(path);
		else if (/\.(jpe?g|png|webp)$/i.test(name)) yield path;
	}
}

interface TargetSize {
	dir: string;
	apply: (image: Bun.Image, size: { width: number; height: number }) => Bun.Image;
	quality: number;
	/**
	 * Only write this copy when the original is wider than this. A narrower original
	 * would come out identical to a smaller copy, wasting space for nothing.
	 */
	minWidth?: number;
}

const sizes: TargetSize[] = [
	{
		// Lists show the photo in a square with object-cover, so keeping the aspect ratio is fine
		// and avoids a stretched picture.
		dir: 'static/images/thumbs',
		apply: (img) => img.resize(144, 144, { fit: 'inside' }),
		quality: 72
	},
	{
		// Never enlarge a small original.
		dir: 'static/images/medium',
		apply: (img, size) => (size.width > 900 ? img.resize(900) : img),
		quality: 74
	},
	{
		// The lightbox fills the screen; 1600 px stays crisp on a phone and halves the
		// megabytes the original costs. Originals at most 900 px wide are skipped: the
		// medium copy already is the whole photo, so a large copy would only repeat it.
		dir: 'static/images/large',
		minWidth: 900,
		apply: (img, size) => (size.width > 1600 ? img.resize(1600) : img),
		quality: 76
	}
];

let written = 0;
for (const file of walk(source)) {
	const rel = relative(source, file).replace(/\.[^.]+$/, '.webp');
	const size = await new Bun.Image(file).metadata();
	for (const { dir, apply, quality, minWidth } of sizes) {
		if (minWidth && size.width <= minWidth) continue;
		const out = join(dir, rel);
		if (existsSync(out) && statSync(out).mtimeMs >= statSync(file).mtimeMs) continue;
		mkdirSync(dirname(out), { recursive: true });
		await apply(new Bun.Image(file), size).webp({ quality }).write(out);
		written++;
	}
}
console.log(`wrote ${written} files`);

/// <reference types="bun" />
/**
 * Regenerates src/lib/iconData.ts from @iconify-json/fluent and @iconify-json/fluent-emoji.
 * Only the icons named in src/lib/iconNames.ts are written, so the bundle stays small.
 * Run after adding an entry to fluentNames:
 *   bun scripts/generate-icon-data.ts
 */
import { fluentNames } from '../src/lib/iconNames';

interface IconifySet {
	icons: Record<string, { body: string; width?: number; height?: number }>;
	width?: number;
	height?: number;
}

const fluent: IconifySet = await Bun.file('node_modules/@iconify-json/fluent/icons.json').json();
const emoji: IconifySet = await Bun.file(
	'node_modules/@iconify-json/fluent-emoji/icons.json'
).json();

const entries: Record<string, { body: string; width: number; height: number }> = {};
const missing: string[] = [];

for (const key of Object.values(fluentNames)) {
	const [set, name] = key.startsWith('emoji:')
		? [emoji, key.slice('emoji:'.length)]
		: [fluent, key];
	const icon = set.icons[name];
	if (!icon) {
		missing.push(key);
		continue;
	}
	entries[key] = {
		body: icon.body,
		width: icon.width ?? set.width ?? 20,
		height: icon.height ?? set.height ?? 20
	};
}

if (missing.length > 0) {
	console.error('Unknown icon names:', missing.join(', '));
	process.exit(1);
}

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const lines = [
	'// Generated from @iconify-json/fluent and @iconify-json/fluent-emoji - only the icons this app uses.',
	'// Regenerate with scripts/generate-icon-data.ts if the set changes.',
	'export const iconData: Record<string, { body: string; width: number; height: number }> = {'
];

for (const key of Object.keys(entries).sort()) {
	const icon = entries[key];
	lines.push(`\t${quote(key)}: {`);
	lines.push(`\t\tbody: ${quote(icon.body)},`);
	lines.push(`\t\twidth: ${icon.width},`);
	lines.push(`\t\theight: ${icon.height}`);
	lines.push('\t},');
}

lines.push('};', '');
await Bun.write('src/lib/iconData.ts', lines.join('\n'));
console.log(`wrote src/lib/iconData.ts with ${Object.keys(entries).length} icons`);

/// <reference types="bun" />
/**
 * Regenerates src/lib/iconData.ts (line icons) and src/lib/iconDataEmoji.ts (emoji artwork)
 * from @iconify-json/fluent and @iconify-json/fluent-emoji. Only the icons named in
 * src/lib/iconNames.ts are written, so the bundle stays small. Emoji artwork is kept in a
 * separate module that is loaded on demand through loadEmojiIcons().
 * Run after adding an entry to fluentNames:
 *   bun scripts/generate-icon-data.ts
 */
import { fluentNames } from '../src/lib/iconNames';

interface IconifySet {
	icons: Record<string, { body: string; width?: number; height?: number }>;
	width?: number;
	height?: number;
}

type IconEntry = { body: string; width: number; height: number };

const fluent: IconifySet = await Bun.file('node_modules/@iconify-json/fluent/icons.json').json();
const emoji: IconifySet = await Bun.file(
	'node_modules/@iconify-json/fluent-emoji/icons.json'
).json();

const fluentEntries: Record<string, IconEntry> = {};
const emojiEntries: Record<string, IconEntry> = {};
const missing: string[] = [];

for (const key of Object.values(fluentNames)) {
	if (key.startsWith('emoji:')) {
		const name = key.slice('emoji:'.length);
		const icon = emoji.icons[name];
		if (!icon) {
			missing.push(key);
			continue;
		}
		emojiEntries[key] = {
			body: icon.body,
			width: icon.width ?? emoji.width ?? 32,
			height: icon.height ?? emoji.height ?? 32
		};
	} else {
		const icon = fluent.icons[key];
		if (!icon) {
			missing.push(key);
			continue;
		}
		fluentEntries[key] = {
			body: icon.body,
			width: icon.width ?? fluent.width ?? 20,
			height: icon.height ?? fluent.height ?? 20
		};
	}
}

if (missing.length > 0) {
	console.error('Unknown icon names:', missing.join(', '));
	process.exit(1);
}

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function pushEntries(lines: string[], entries: Record<string, IconEntry>) {
	const keys = Object.keys(entries).sort();
	keys.forEach((key, index) => {
		const icon = entries[key];
		lines.push(`\t${quote(key)}: {`);
		lines.push(`\t\tbody: ${quote(icon.body)},`);
		lines.push(`\t\twidth: ${icon.width},`);
		lines.push(`\t\theight: ${icon.height}`);
		lines.push(index < keys.length - 1 ? '\t},' : '\t}');
		if (index < keys.length - 1) lines.push('');
	});
}

const fluentLines = [
	'// Generated from @iconify-json/fluent - only the line icons this app uses.',
	'// Regenerate with scripts/generate-icon-data.ts if the set changes.',
	'//',
	'// The emoji artwork is much larger and only needed for category chips and map pins, so it',
	'// lives in iconDataEmoji.ts and is merged in on demand (see loadEmojiIcons below). The stubs',
	'// keep the name table complete and give the svg the right viewBox before the artwork arrives.',
	'export const iconData: Record<string, { body: string; width: number; height: number }> = {'
];
pushEntries(fluentLines, fluentEntries);
fluentLines.push('};', '');

const emojiNames = Object.keys(emojiEntries)
	.map((key) => key.slice('emoji:'.length))
	.sort();

fluentLines.push(
	'/** Emoji names whose artwork lives in iconDataEmoji.ts; all are 32x32. */',
	'const emojiNames = [',
	...emojiNames.map((name, index) => `\t'${name}'${index < emojiNames.length - 1 ? ',' : ''}`),
	'];',
	'for (const name of emojiNames) {',
	"\ticonData[`emoji:${name}`] = { body: '', width: 32, height: 32 };",
	'}',
	'',
	'let emojiLoad: Promise<void> | null = null;',
	'',
	'/**',
	' * Loads the emoji artwork once and merges it into iconData. The promise is cached, so every',
	' * icon that asks for an emoji shares one request, and pages that only show line icons never',
	' * call this at all.',
	' */',
	'export function loadEmojiIcons(): Promise<void> {',
	"\treturn (emojiLoad ??= import('./iconDataEmoji').then((module) => {",
	'\t\tObject.assign(iconData, module.iconDataEmoji);',
	'\t}));',
	'}',
	''
);

const emojiLines = [
	'// Generated from @iconify-json/fluent-emoji - the emoji artwork used by category chips and map pins.',
	'// Kept apart from iconData.ts so pages that only show line icons never download it; it is',
	'// loaded on demand through loadEmojiIcons() in iconData.ts.',
	'export const iconDataEmoji: Record<string, { body: string; width: number; height: number }> = {'
];
pushEntries(emojiLines, emojiEntries);
emojiLines.push('};', '');

await Bun.write('src/lib/iconData.ts', fluentLines.join('\n'));
await Bun.write('src/lib/iconDataEmoji.ts', emojiLines.join('\n'));
console.log(
	`wrote src/lib/iconData.ts with ${Object.keys(fluentEntries).length} icons and src/lib/iconDataEmoji.ts with ${Object.keys(emojiEntries).length} emoji`
);

import { describe, expect, it } from 'vitest';
import { iconData, loadEmojiIcons } from './iconData';
import { fluentNames } from './iconNames';

describe('generated icon data', () => {
	it('keeps emoji artwork out of the initial icon data and loads it once', async () => {
		const emojiKeys = Object.values(fluentNames).filter((key) => key.startsWith('emoji:'));
		expect(emojiKeys.length).toBeGreaterThan(0);
		for (const key of emojiKeys) {
			expect(iconData[key]).toEqual({ body: '', width: 32, height: 32 });
		}

		const first = loadEmojiIcons();
		expect(loadEmojiIcons()).toBe(first);
		await first;

		for (const key of emojiKeys) {
			expect(iconData[key]?.body.length).toBeGreaterThan(0);
		}
	});

	it('ships real bodies for every line icon', () => {
		const lineKeys = Object.values(fluentNames).filter((key) => !key.startsWith('emoji:'));
		expect(lineKeys.every((key) => (iconData[key]?.body.length ?? 0) > 0)).toBe(true);
	});
});

import { describe, expect, it } from 'vitest';
import { iconData } from './iconData';
import { categoryIcons, fluentNames, locationEmoji } from './iconNames';
import { fluentImg, fluentSvg, locationIconName } from './icons';

describe('icon set', () => {
	it('resolves every short name to icon data', () => {
		const missing = Object.entries(fluentNames)
			.filter(([, fluent]) => !iconData[fluent])
			.map(([short, fluent]) => `${short} -> ${fluent}`);
		expect(missing).toEqual([]);
	});

	it('resolves every category and location emoji icon', () => {
		const names = [...Object.values(categoryIcons), ...Object.values(locationEmoji)];
		expect(names.filter((name) => !fluentNames[name])).toEqual([]);
	});

	it('falls back to an info icon for unknown names', () => {
		expect(fluentSvg('does-not-exist')).toBe('');
		expect(fluentImg('does-not-exist')).toBe('');
	});

	it('renders svg markup with the icon viewBox', () => {
		const svg = fluentSvg('star');
		expect(svg).toContain('<svg');
		expect(svg).toContain('viewBox="0 0 20 20"');
		expect(svg).toContain('aria-hidden="true"');
	});

	it('renders img markup and caches it', () => {
		const first = fluentImg('nature', 18);
		expect(first).toContain('<img');
		expect(first).toContain('width="18"');
		expect(fluentImg('nature', 18)).toBe(first);
	});

	it('picks a hand-picked emoji before the category', () => {
		expect(locationIconName({ icon: '🎥', categories: ['nature'] })).toBe('film');
		expect(locationIconName({ icon: '🍺', categories: ['culture', 'drinks'] })).toBe('culture');
		expect(locationIconName({ categories: [] })).toBe('nature');
	});
});

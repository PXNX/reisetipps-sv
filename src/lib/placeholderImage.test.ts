import { describe, expect, it } from 'vitest';
import { allCategories } from '#lib/categories';
import { placeholderImage } from '#lib/placeholderImage';

const PREFIX = 'data:image/svg+xml,';

function svgOf(url: string): string {
	expect(url.startsWith(PREFIX)).toBe(true);
	return decodeURIComponent(url.slice(PREFIX.length));
}

describe('placeholder image', () => {
	it('returns an inline SVG data URL', () => {
		const svg = svgOf(placeholderImage(['nature']));
		expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
		expect(svg).toContain('width="640"');
		expect(svg).toContain('height="360"');
	});

	it('uses the first category for the gradient', () => {
		const svg = svgOf(placeholderImage(['cheese']));
		expect(svg).toContain('#6b4f1d');
		expect(svg).toContain('#f2c94c');
	});

	it('falls back to nature without a category', () => {
		const empty = svgOf(placeholderImage([]));
		expect(empty).toBe(svgOf(placeholderImage(['nature'])));
		expect(empty).toContain('#1f4d3a');
	});

	it('ignores later categories once the first one is known', () => {
		expect(svgOf(placeholderImage(['culture', 'nature']))).toBe(
			svgOf(placeholderImage(['culture']))
		);
	});

	it('gives every category its own image', () => {
		const urls = allCategories.map((category) => placeholderImage([category]));
		expect(new Set(urls).size).toBe(allCategories.length);
	});
});

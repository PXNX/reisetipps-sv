import { describe, expect, it } from 'vitest';
import { mediumPhoto, thumbnail } from '#lib/photos';
import { placeholderImage } from '#lib/placeholderImage';
import { makeLocation } from '#lib/test/mocks';

describe('photo helpers', () => {
	it('rewrites a bundled original to a thumbnail', () => {
		const location = makeLocation({
			categories: ['nature'],
			image: {
				url: '/images/locations/nature/see-1.jpg',
				alt: { de: 'See', en: 'Lake' },
				attribution: 'Test'
			}
		});
		expect(thumbnail(location)).toBe('/images/thumbs/nature/see-1.webp');
	});

	it('rewrites a bundled original to a medium photo', () => {
		expect(mediumPhoto('/images/locations/culture/burg-1.jpg')).toBe(
			'/images/medium/culture/burg-1.webp'
		);
	});

	it('replaces any original file extension with webp', () => {
		expect(mediumPhoto('/images/locations/nature/see.png')).toBe('/images/medium/nature/see.webp');
	});

	it('leaves foreign and already-resized URLs alone', () => {
		const url = 'https://upload.wikimedia.org/wikipedia/commons/a/b/photo.jpg';
		expect(mediumPhoto(url)).toBe(url);
		expect(mediumPhoto('/images/medium/nature/see.webp')).toBe('/images/medium/nature/see.webp');
		expect(mediumPhoto('/images/thumbs/nature/see.webp')).toBe('/images/thumbs/nature/see.webp');
	});

	it('falls back to the placeholder without a photo', () => {
		expect(thumbnail({ categories: ['cheese'] })).toBe(placeholderImage(['cheese']));
	});
});

import { describe, expect, it } from 'vitest';
import { canvasToBlob, renderPostcard } from '#lib/postcard';
import { makeLocation, mockCanvas, mockImage } from '#lib/test/mocks';

describe('postcard renderer', () => {
	it('draws a 1080x1350 card with the place title, stamp and note', async () => {
		const canvasMock = mockCanvas();
		const imageMock = mockImage(1600, 1200);
		try {
			const location = makeLocation({
				name: { de: 'Testhafen am See', en: 'Test harbour by the lake' },
				nearestStation: 'Konstanz',
				categories: ['nature'],
				image: {
					url: '/images/locations/nature/test-1.jpg',
					alt: { de: 'Testhafen', en: 'Test harbour' },
					attribution: 'Test'
				}
			});

			const canvas = await renderPostcard(location, 'de', 'Schöne Grüße vom See');

			expect(canvas.width).toBe(1080);
			expect(canvas.height).toBe(1350);
			expect(canvasMock.texts).toContain('Testhafen am See');
			expect(canvasMock.texts.some((text) => text.includes('Schöne Grüße'))).toBe(true);
			expect(canvasMock.texts).toContain('Bodensee Guide');
			expect(canvasMock.texts).toContain('BODENSEE');
			expect(canvasMock.calls.some((call) => call.method === 'drawImage')).toBe(true);
		} finally {
			imageMock.restore();
			canvasMock.restore();
		}
	});

	it('loads the medium version of the cover photo', async () => {
		const canvasMock = mockCanvas();
		const imageMock = mockImage(1600, 1200);
		try {
			const location = makeLocation({
				image: {
					url: '/images/locations/nature/test-1.jpg',
					alt: { de: 'Test', en: 'Test' },
					attribution: 'Test'
				}
			});
			await renderPostcard(location, 'de', '');
			expect(imageMock.instances).toHaveLength(1);
			expect(imageMock.instances[0].src).toBe('/images/medium/nature/test-1.webp');
		} finally {
			imageMock.restore();
			canvasMock.restore();
		}
	});

	it('uses the English title when asked for English', async () => {
		const canvasMock = mockCanvas();
		const imageMock = mockImage();
		try {
			const location = makeLocation({
				name: { de: 'Testhafen am See', en: 'Test harbour by the lake' }
			});
			await renderPostcard(location, 'en', '');
			expect(canvasMock.texts).toContain('Test harbour by the lake');
		} finally {
			imageMock.restore();
			canvasMock.restore();
		}
	});

	it('resolves a PNG blob', async () => {
		const canvasMock = mockCanvas();
		try {
			const blob = await canvasToBlob(canvasMock.canvas);
			expect(blob).toBeInstanceOf(Blob);
			expect(blob?.type).toBe('image/png');
		} finally {
			canvasMock.restore();
		}
	});
});

import { describe, expect, it } from 'vitest';
import { buildTipMessage } from '#lib/tipDraft';

describe('tip draft', () => {
	it('trims every field and keeps the URL on its own line', () => {
		const message = buildTipMessage(
			{
				place: '  Hafen  ',
				town: ' Konstanz ',
				note: ' Schöner Blick ',
				url: ' https://example.com/hafen '
			},
			'de'
		);
		expect(message).toBe(
			[
				'Neuer Tipp für den Bodensee Guide',
				'Ort: Hafen',
				'Ortsteil: Konstanz',
				'',
				'Schöner Blick',
				'',
				'https://example.com/hafen'
			].join('\n')
		);
	});

	it('uses an em dash for empty fields', () => {
		const message = buildTipMessage({ place: '  ', town: '', note: '', url: '' }, 'de');
		expect(message).toContain('Ort: —');
		expect(message).toContain('Ortsteil: —');
		expect(message.endsWith('\n\n—')).toBe(true);
	});

	it('only includes the URL when one is present', () => {
		const without = buildTipMessage(
			{ place: 'Hafen', town: 'Konstanz', note: 'Tipp', url: '   ' },
			'de'
		);
		expect(without).not.toContain('http');
		expect(without.split('\n')).toHaveLength(5);
	});

	it('writes the English variant', () => {
		const message = buildTipMessage(
			{ place: 'Harbour', town: 'Konstanz', note: 'Nice view', url: 'https://example.com' },
			'en'
		);
		expect(message).toBe(
			[
				'New tip for the Bodensee Guide',
				'Place: Harbour',
				'Town: Konstanz',
				'',
				'Nice view',
				'',
				'https://example.com'
			].join('\n')
		);
	});

	it('falls back to an em dash in English too', () => {
		const message = buildTipMessage({ place: '', town: '', note: '', url: '' }, 'en');
		expect(message).toContain('Place: —');
		expect(message).toContain('Town: —');
	});
});

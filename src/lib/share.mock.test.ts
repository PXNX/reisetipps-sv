import { describe, expect, it } from 'vitest';
import { parseShareState, shareOrCopy, sharePath } from '#lib/share';
import { mockClipboard, mockShare } from '#lib/test/mocks';

const known = new Set(['mock-alpha', 'mock-beta']);

describe('share links with an injected id set', () => {
	it('accepts a mock id through the injected set', () => {
		const state = parseShareState(
			new URLSearchParams('focus=mock-alpha&tour=mock-alpha,mock-beta'),
			known
		);
		expect(state.focus).toBe('mock-alpha');
		expect(state.tour).toEqual(['mock-alpha', 'mock-beta']);
	});

	it('rejects ids outside the injected set', () => {
		const state = parseShareState(
			new URLSearchParams('focus=mainau&tour=mainau,mock-alpha'),
			known
		);
		expect(state.focus).toBeNull();
		expect(state.tour).toEqual(['mock-alpha']);
	});

	it('keeps the real locations as the default set', () => {
		const state = parseShareState(new URLSearchParams('focus=mainau&tour=mainau'));
		expect(state.focus).toBe('mainau');
		expect(state.tour).toEqual(['mainau']);
	});

	it('serialises only ids known to the injected set', () => {
		const path = sharePath(
			{ focus: 'mock-alpha', tour: ['mock-beta', 'mainau'], mode: 'bike' },
			known
		);
		const params = new URLSearchParams(path.split('?')[1]);
		expect(params.get('focus')).toBe('mock-alpha');
		expect(params.get('tour')).toBe('mock-beta');
		expect(params.get('mode')).toBe('bike');
	});

	it('drops an unknown focus and an empty tour', () => {
		expect(sharePath({ focus: 'mainau', tour: ['nope'] }, known)).toBe('/');
	});
});

describe('shareOrCopy', () => {
	it('uses the Web Share sheet when the device offers one', async () => {
		const share = mockShare();
		try {
			await expect(
				shareOrCopy('https://example.com/plan', 'Mein Plan', 'Zwei Stopps')
			).resolves.toBe('shared');
			expect(share.calls).toEqual([
				{ title: 'Mein Plan', text: 'Zwei Stopps', url: 'https://example.com/plan' }
			]);
		} finally {
			share.restore();
		}
	});

	it('falls back to the clipboard without a share sheet', async () => {
		const clipboard = mockClipboard();
		try {
			await expect(shareOrCopy('https://example.com/plan', 'Mein Plan', '')).resolves.toBe(
				'copied'
			);
			expect(clipboard.writes).toEqual(['https://example.com/plan']);
		} finally {
			clipboard.restore();
		}
	});
});

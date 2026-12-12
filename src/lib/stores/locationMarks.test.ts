import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockLocalStorage } from '#lib/test/mocks';

vi.mock('$app/env', () => ({ browser: true, dev: true }));

let storage: ReturnType<typeof mockLocalStorage>;

beforeEach(() => {
	vi.resetModules();
	storage = mockLocalStorage();
});

afterEach(() => {
	storage.restore();
	vi.resetModules();
});

function loadMarks() {
	return import('#lib/stores/locationMarks.svelte');
}

function stored(key: string): unknown {
	const raw = storage.storage.getItem(key);
	return raw === null ? null : JSON.parse(raw);
}

describe('location marks', () => {
	it('starts with empty sets', async () => {
		const { locationMarks } = await loadMarks();
		expect(locationMarks.visited.size).toBe(0);
		expect(locationMarks.wishlist.size).toBe(0);
		expect(locationMarks.isVisited('mainau')).toBe(false);
		expect(locationMarks.isWishlisted('mainau')).toBe(false);
	});

	it('toggles a visited mark and persists it', async () => {
		const { locationMarks } = await loadMarks();
		locationMarks.toggleVisited('mainau');
		expect(locationMarks.isVisited('mainau')).toBe(true);
		expect(stored('visited-locations')).toEqual(['mainau']);

		locationMarks.toggleVisited('mainau');
		expect(locationMarks.isVisited('mainau')).toBe(false);
		expect(stored('visited-locations')).toEqual([]);
	});

	it('toggles a wishlist mark and persists it', async () => {
		const { locationMarks } = await loadMarks();
		locationMarks.toggleWishlist('pfaender');
		expect(locationMarks.isWishlisted('pfaender')).toBe(true);
		expect(stored('wishlist-locations')).toEqual(['pfaender']);

		locationMarks.toggleWishlist('pfaender');
		expect(locationMarks.isWishlisted('pfaender')).toBe(false);
		expect(stored('wishlist-locations')).toEqual([]);
	});

	it('keeps visited and wishlist exclusive when marking visited', async () => {
		const { locationMarks } = await loadMarks();
		locationMarks.toggleWishlist('mainau');
		expect(locationMarks.isWishlisted('mainau')).toBe(true);

		locationMarks.toggleVisited('mainau');
		expect(locationMarks.isVisited('mainau')).toBe(true);
		expect(locationMarks.isWishlisted('mainau')).toBe(false);
		expect(stored('wishlist-locations')).toEqual([]);
		expect(stored('visited-locations')).toEqual(['mainau']);
	});

	it('loads persisted marks after a reload', async () => {
		storage.storage.setItem('visited-locations', JSON.stringify(['mainau']));
		storage.storage.setItem('wishlist-locations', JSON.stringify(['pfaender']));

		const { locationMarks } = await loadMarks();
		expect(locationMarks.isVisited('mainau')).toBe(true);
		expect(locationMarks.isWishlisted('pfaender')).toBe(true);
	});

	it('tolerates invalid stored JSON', async () => {
		storage.storage.setItem('visited-locations', '{oops');
		storage.storage.setItem('wishlist-locations', 'not json');

		const { locationMarks } = await loadMarks();
		expect(locationMarks.visited.size).toBe(0);
		expect(locationMarks.wishlist.size).toBe(0);
	});
});

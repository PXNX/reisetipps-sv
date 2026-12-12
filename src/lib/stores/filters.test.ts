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

function loadFilters() {
	return import('#lib/stores/filters.svelte');
}

function stored(): unknown {
	const raw = storage.storage.getItem('recommend-filters');
	return raw === null ? null : JSON.parse(raw);
}

describe('filter store', () => {
	it('starts empty and inactive', async () => {
		const { filters } = await loadFilters();
		expect(filters.categories).toEqual([]);
		expect(filters.duration).toBeNull();
		expect(filters.active).toBe(false);
	});

	it('toggles categories and persists them', async () => {
		const { filters } = await loadFilters();
		filters.toggleCategory('nature');
		filters.toggleCategory('culture');
		expect(filters.categories).toEqual(['nature', 'culture']);
		expect(filters.active).toBe(true);
		expect(stored()).toEqual({ categories: ['nature', 'culture'], duration: null });

		filters.toggleCategory('nature');
		expect(filters.categories).toEqual(['culture']);
	});

	it('sets a duration and toggles it off again', async () => {
		const { filters } = await loadFilters();
		filters.setDuration('short');
		expect(filters.duration).toBe('short');
		expect(stored()).toEqual({ categories: [], duration: 'short' });

		filters.setDuration('short');
		expect(filters.duration).toBeNull();
		expect(stored()).toEqual({ categories: [], duration: null });
	});

	it('replaces the duration when another one is chosen', async () => {
		const { filters } = await loadFilters();
		filters.setDuration('short');
		filters.setDuration('long');
		expect(filters.duration).toBe('long');
	});

	it('resets everything', async () => {
		const { filters } = await loadFilters();
		filters.toggleCategory('nature');
		filters.setDuration('medium');
		filters.reset();
		expect(filters.categories).toEqual([]);
		expect(filters.duration).toBeNull();
		expect(filters.active).toBe(false);
		expect(stored()).toEqual({ categories: [], duration: null });
	});

	it('loads persisted filters after a reload', async () => {
		storage.storage.setItem(
			'recommend-filters',
			JSON.stringify({ categories: ['nature', 'cheese'], duration: 'medium' })
		);
		const { filters } = await loadFilters();
		expect(filters.categories).toEqual(['nature', 'cheese']);
		expect(filters.duration).toBe('medium');
		expect(filters.active).toBe(true);
	});

	it('drops invalid stored values', async () => {
		storage.storage.setItem(
			'recommend-filters',
			JSON.stringify({ categories: ['nature', 'bogus', 7], duration: 'forever' })
		);
		const { filters } = await loadFilters();
		expect(filters.categories).toEqual(['nature']);
		expect(filters.duration).toBeNull();
	});

	it('tolerates a non-array categories value', async () => {
		storage.storage.setItem(
			'recommend-filters',
			JSON.stringify({ categories: 'nature', duration: 'short' })
		);
		const { filters } = await loadFilters();
		expect(filters.categories).toEqual([]);
		expect(filters.duration).toBe('short');
	});

	it('tolerates invalid stored JSON', async () => {
		storage.storage.setItem('recommend-filters', '{oops');
		const { filters } = await loadFilters();
		expect(filters.categories).toEqual([]);
		expect(filters.duration).toBeNull();
	});
});

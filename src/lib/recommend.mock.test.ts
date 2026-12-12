import { describe, expect, it } from 'vitest';
import {
	findMatches,
	pickRecommendation,
	scoreLocation,
	type RecommendFilters
} from '#lib/recommend';
import { haversineDistanceKm } from '#lib/geo';
import { makeLocation, mockLocations } from '#lib/test/mocks';

const noFilters: RecommendFilters = { categories: [], duration: null, origin: null };
const pool = mockLocations;
const mockIds = new Set(pool.map((location) => location.id));

describe('recommend with an injected pool', () => {
	it('only returns mock ids', () => {
		const matches = findMatches(noFilters, pool);
		expect(matches).toHaveLength(pool.length);
		expect(matches.every((location) => mockIds.has(location.id))).toBe(true);
	});

	it('never leaks a real location', () => {
		const ids = findMatches({ categories: ['culture'], duration: null, origin: null }, pool).map(
			(location) => location.id
		);
		expect(ids.length).toBeGreaterThan(0);
		expect(ids).not.toContain('mainau');
		expect(ids).not.toContain('konstanz-altstadt');
	});

	it('filters the mock pool by duration', () => {
		const short = findMatches({ categories: [], duration: 'short', origin: null }, pool);
		expect(short.length).toBeGreaterThan(0);
		expect(short.every((location) => location.duration.includes('short'))).toBe(true);
		expect(short.length).toBeLessThan(pool.length);
	});

	it('filters the mock pool by category', () => {
		const culinary = findMatches({ categories: ['culinary'], duration: null, origin: null }, pool);
		expect(culinary.length).toBeGreaterThan(0);
		expect(culinary.every((location) => location.categories.includes('culinary'))).toBe(true);
	});

	it('sorts same-score matches by distance inside the mock pool', () => {
		const origin: [number, number] = [47.6605, 9.1775];
		const sorted = findMatches({ categories: [], duration: null, origin }, pool);
		const distances = sorted.map((location) => haversineDistanceKm(origin, location.coordinates));
		expect([...distances].sort((a, b) => a - b)).toEqual(distances);
	});

	it('picks only from the mock pool', () => {
		for (let i = 0; i < 25; i++) {
			const picked = pickRecommendation(noFilters, [], pool);
			expect(picked).not.toBeNull();
			expect(mockIds.has(picked!.id)).toBe(true);
		}
	});

	it('honours exclusions inside the mock pool', () => {
		const excludeIds = pool.slice(0, -1).map((location) => location.id);
		expect(pickRecommendation(noFilters, excludeIds, pool)?.id).toBe(pool[pool.length - 1].id);
	});

	it('returns null for an empty pool', () => {
		expect(pickRecommendation(noFilters, [], [])).toBeNull();
	});

	it('keeps scoreLocation generic', () => {
		const custom = makeLocation({
			id: 'custom-place',
			categories: ['cheese'],
			duration: ['long']
		});
		expect(scoreLocation(custom, { categories: ['cheese'], duration: 'long', origin: null })).toBe(
			1
		);
		expect(
			scoreLocation(custom, { categories: ['nature'], duration: null, origin: null })
		).toBeNull();
		expect(scoreLocation(custom, { categories: [], duration: 'short', origin: null })).toBeNull();
		expect(scoreLocation(custom, noFilters)).toBe(0);
	});
});

import { describe, expect, it } from 'vitest';
import { collections, getCollection } from '#lib/collections';
import { locations } from '#lib/data/locations';
import { seasonalGuideFor, seasonalGuides } from '#lib/miniGuides';

const locationIds = new Set(locations.map((location) => location.id));

describe('collections', () => {
	it('resolves every collection through getCollection', () => {
		for (const collection of collections) {
			expect(getCollection(collection.id)?.id, collection.id).toBe(collection.id);
		}
	});

	it('resolves weather and seasonal guides too', () => {
		expect(getCollection('regen-tag')?.id).toBe('regen-tag');
		expect(getCollection('sommer')?.id).toBe('sommer');
	});

	it('returns null for unknown or missing ids', () => {
		expect(getCollection('does-not-exist')).toBeNull();
		expect(getCollection(null)).toBeNull();
	});

	it('only points at places that exist', () => {
		for (const collection of collections) {
			for (const id of collection.placeIds) {
				expect(locationIds.has(id), `${collection.id} -> ${id}`).toBe(true);
			}
		}
	});

	it('has no duplicate place inside a collection', () => {
		for (const collection of collections) {
			expect(new Set(collection.placeIds).size, collection.id).toBe(collection.placeIds.length);
		}
	});

	it('gives every collection a localized title and subtitle', () => {
		for (const collection of collections) {
			expect(collection.title.de.length, collection.id).toBeGreaterThan(0);
			expect(collection.title.en.length, collection.id).toBeGreaterThan(0);
			expect(collection.subtitle.de.length, collection.id).toBeGreaterThan(0);
			expect(collection.subtitle.en.length, collection.id).toBeGreaterThan(0);
		}
	});

	it('picks the seasonal guide for every month', () => {
		const expected: Record<number, string> = {
			1: 'winter',
			2: 'winter',
			3: 'fruehling',
			4: 'fruehling',
			5: 'fruehling',
			6: 'sommer',
			7: 'sommer',
			8: 'sommer',
			9: 'herbst',
			10: 'herbst',
			11: 'herbst',
			12: 'winter'
		};
		for (let month = 1; month <= 12; month++) {
			// Noon UTC keeps the date stable around the Europe/Berlin day boundary.
			const date = new Date(Date.UTC(2026, month - 1, 15, 12));
			expect(seasonalGuideFor(date).id, `month ${month}`).toBe(expected[month]);
		}
	});

	it('covers every month of the year', () => {
		const months = seasonalGuides.flatMap((guide) => guide.months ?? []);
		expect(new Set(months).size).toBe(12);
		expect([...months].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
	});
});

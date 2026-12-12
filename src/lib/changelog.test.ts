import { describe, expect, it } from 'vitest';
import { changelog, entriesOn, entryDates, latestDate } from './changelog';

describe('changelog', () => {
	it('is ordered newest first', () => {
		const dates = changelog.map((entry) => entry.date);
		expect([...dates].sort().reverse()).toEqual(dates);
	});

	it('has exactly one entry per day', () => {
		const dates = changelog.map((entry) => entry.date);
		expect(new Set(dates).size).toBe(dates.length);
	});

	it('uses ISO days', () => {
		for (const entry of changelog) expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
	});

	it('has a title and at least one change per entry', () => {
		for (const entry of changelog) {
			expect(entry.title.de.length).toBeGreaterThan(0);
			expect(entry.title.en.length).toBeGreaterThan(0);
			expect(entry.changes.length).toBeGreaterThan(0);
		}
	});

	it('fills both languages for every text', () => {
		for (const entry of changelog) {
			for (const change of [entry.title, ...entry.changes]) {
				expect(change.de.trim()).not.toBe('');
				expect(change.en.trim()).not.toBe('');
			}
		}
	});

	it('marks exactly the days that have an entry', () => {
		const marked = entryDates();
		expect(marked.size).toBe(changelog.length);
		for (const entry of changelog) expect(marked.has(entry.date)).toBe(true);
	});

	it('filters by day and returns everything without one', () => {
		const day = changelog[0].date;
		expect(entriesOn(day).every((entry) => entry.date === day)).toBe(true);
		expect(entriesOn(day).length).toBe(1);
		expect(entriesOn(null)).toEqual(changelog);
		expect(entriesOn('1999-01-01')).toEqual([]);
	});

	it('exposes the newest day as the latest date', () => {
		expect(latestDate).toBe(changelog[0].date);
	});
});

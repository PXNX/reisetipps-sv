import { describe, expect, it } from 'vitest';
import {
	changelog,
	countByKind,
	countChanges,
	entriesOn,
	entryDates,
	groupByMonth,
	latestDate,
	searchEntries
} from './changelog';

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

	it('counts changes across entries', () => {
		expect(countChanges()).toBe(changelog.reduce((sum, entry) => sum + entry.changes.length, 0));
		expect(countChanges([])).toBe(0);
	});

	it('counts entries per kind', () => {
		const counts = countByKind();
		const total = counts.feature + counts.fix + counts.polish;
		expect(total).toBe(changelog.length);
		for (const entry of changelog) expect(counts[entry.kind]).toBeGreaterThan(0);
		expect(countByKind([])).toEqual({ feature: 0, fix: 0, polish: 0 });
	});

	it('groups entries into months without losing any', () => {
		const months = groupByMonth();
		expect(months.flatMap((month) => month.entries)).toEqual(changelog);
		expect(months.map((month) => month.key)).toEqual([
			...new Set(changelog.map((entry) => entry.date.slice(0, 7)))
		]);
		expect(groupByMonth([])).toEqual([]);
	});

	it('searches titles and changes, ignoring case and accents', () => {
		const entries = [
			{
				date: '2026-01-01',
				kind: 'feature' as const,
				title: { de: 'Käse am See', en: 'Cheese by the lake' },
				changes: [{ de: 'Die Straße ist neu', en: 'The road is new' }]
			}
		];
		expect(searchEntries('kase', entries)).toEqual(entries);
		expect(searchEntries('CHEESE', entries)).toEqual(entries);
		expect(searchEntries('strasse', entries)).toEqual(entries);
		expect(searchEntries('   ', entries)).toEqual(entries);
		expect(searchEntries('map', entries)).toEqual([]);
	});
});

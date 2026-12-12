import { describe, expect, it } from 'vitest';
import { buildItinerary } from '#lib/itinerary';
import { makeLocation } from '#lib/test/mocks';

const stops = [
	makeLocation({
		name: { de: 'Hafen Konstanz', en: 'Konstanz Harbour' },
		nearestStation: 'Konstanz',
		duration: ['short']
	}),
	makeLocation({
		id: 'mock-pfaender',
		name: { de: 'Pfänder', en: 'Pfänder' },
		nearestStation: 'Bregenz',
		duration: ['medium']
	})
];

describe('itinerary', () => {
	it('writes a German day plan', () => {
		const text = buildItinerary(stops, 'walk', 'de');
		expect(text.split('\n')[0]).toBe('Mein Tag am Bodensee');
		expect(text).toContain('1. Hafen Konstanz');
		expect(text).toContain('2. Pfänder');
		expect(text).toContain('   Konstanz · Kurzer Stopp');
		expect(text).toContain('   Bregenz · Ein paar Stunden');
		expect(text).toContain('Unterwegs: zu Fuß');
	});

	it('writes an English day plan with English names', () => {
		const text = buildItinerary(stops, 'walk', 'en');
		expect(text.split('\n')[0]).toBe('My day at Lake Constance');
		expect(text).toContain('1. Konstanz Harbour');
		expect(text).toContain('2. Pfänder');
		expect(text).toContain('Getting around: on foot');
	});

	it('numbers every stop in order', () => {
		const lines = buildItinerary(stops, 'walk', 'de').split('\n');
		const numbered = lines.filter((line) => /^\d+\. /.test(line));
		expect(numbered).toEqual(['1. Hafen Konstanz', '2. Pfänder']);
	});

	it('switches the travel line to the bike', () => {
		expect(buildItinerary(stops, 'bike', 'de')).toContain('Unterwegs: mit dem Rad');
		expect(buildItinerary(stops, 'bike', 'en')).toContain('Getting around: by bike');
	});

	it('appends an optional route link', () => {
		const text = buildItinerary(stops, 'bike', 'de', 'https://example.com/route');
		expect(text).toContain('\nRoute: https://example.com/route');
	});

	it('leaves the route out when no link is given', () => {
		expect(buildItinerary(stops, 'walk', 'de')).not.toContain('Route:');
	});

	it('omits the duration separator for a stop without durations', () => {
		const text = buildItinerary([makeLocation({ duration: [] })], 'walk', 'de');
		expect(text).toContain('   Konstanz\n');
		expect(text).not.toContain('   Konstanz ·');
	});

	it('handles an empty plan', () => {
		expect(buildItinerary([], 'walk', 'de')).toBe('Mein Tag am Bodensee\n\n\nUnterwegs: zu Fuß');
	});
});

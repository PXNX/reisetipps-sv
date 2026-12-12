import { describe, expect, it } from 'vitest';
import {
	makeLocation,
	mockGeolocation,
	mockLocalStorage,
	mockMatchMedia,
	mockLocations
} from '#lib/test/mocks';

describe('mock helpers', () => {
	it('builds fully populated locations with unique ids', () => {
		expect(mockLocations.length).toBeGreaterThanOrEqual(4);
		expect(new Set(mockLocations.map((location) => location.id)).size).toBe(mockLocations.length);
		for (const location of mockLocations) {
			expect(location.name.de.length).toBeGreaterThan(0);
			expect(location.name.en.length).toBeGreaterThan(0);
			expect(location.image?.attribution.length).toBeGreaterThan(0);
			expect(location.images?.length).toBeGreaterThan(1);
			expect(location.openingHours?.en.length).toBeGreaterThan(0);
			expect(location.url).toMatch(/^https:\/\//);
		}
	});

	it('applies overrides on top of the defaults', () => {
		const location = makeLocation({ id: 'custom', coordinates: [1, 2], categories: ['cheese'] });
		expect(location.id).toBe('custom');
		expect(location.coordinates).toEqual([1, 2]);
		expect(location.categories).toEqual(['cheese']);
		expect(location.name.de).toBe('Mock-Hafen Konstanz');
	});

	it('installs matchMedia and restores the global', () => {
		const before = globalThis.matchMedia;
		const { matchMedia, restore } = mockMatchMedia(true);
		try {
			expect(matchMedia('(min-width: 600px)').matches).toBe(true);
			expect(globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
		} finally {
			restore();
		}
		expect(globalThis.matchMedia).toBe(before);
	});

	it('reports a geolocation position and restores navigator', () => {
		const before = navigator.geolocation;
		const { geolocation, restore } = mockGeolocation({ latitude: 47.66, longitude: 9.18 });
		try {
			let position: GeolocationPosition | undefined;
			geolocation.getCurrentPosition((result) => {
				position = result;
			});
			expect(position?.coords.latitude).toBe(47.66);
			expect(position?.coords.longitude).toBe(9.18);
		} finally {
			restore();
		}
		expect(navigator.geolocation).toBe(before);
	});

	it('reports a geolocation error', () => {
		const { geolocation, restore } = mockGeolocation({ code: 1, message: 'denied' });
		try {
			let error: GeolocationPositionError | undefined;
			geolocation.getCurrentPosition(
				() => {},
				(result) => {
					error = result;
				}
			);
			expect(error?.code).toBe(1);
			expect(error?.message).toBe('denied');
		} finally {
			restore();
		}
	});

	it('installs localStorage and restores the global', () => {
		const before = globalThis.localStorage;
		const { storage, restore } = mockLocalStorage();
		try {
			storage.setItem('key', 'value');
			expect(localStorage.getItem('key')).toBe('value');
			expect(localStorage.length).toBe(1);
			expect(localStorage.key(0)).toBe('key');
			storage.removeItem('key');
			expect(localStorage.getItem('key')).toBeNull();
		} finally {
			restore();
		}
		expect(globalThis.localStorage).toBe(before);
	});
});

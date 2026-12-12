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

function loadTour() {
	return import('#lib/stores/tour.svelte');
}

function stored(key: string): unknown {
	const raw = storage.storage.getItem(key);
	return raw === null ? null : JSON.parse(raw);
}

describe('tour store', () => {
	it('starts empty in walk mode', async () => {
		const { tour } = await loadTour();
		expect(tour.count).toBe(0);
		expect([...tour.stops]).toEqual([]);
		expect(tour.mode).toBe('walk');
	});

	it('toggles stops and persists them', async () => {
		const { tour } = await loadTour();
		tour.toggle('mainau');
		expect(tour.has('mainau')).toBe(true);
		expect(tour.count).toBe(1);
		expect(stored('tour-stops')).toEqual(['mainau']);

		tour.toggle('mainau');
		expect(tour.has('mainau')).toBe(false);
		expect(stored('tour-stops')).toEqual([]);
	});

	it('drops unknown ids from stored stops', async () => {
		storage.storage.setItem('tour-stops', JSON.stringify(['mainau', 'ghost-place']));
		const { tour } = await loadTour();
		expect([...tour.stops]).toEqual(['mainau']);
		expect(tour.has('ghost-place')).toBe(false);
	});

	it('tolerates invalid stored stops', async () => {
		storage.storage.setItem('tour-stops', '{oops');
		const { tour } = await loadTour();
		expect(tour.count).toBe(0);
	});

	it('filters unknown ids in setStops and persists the rest', async () => {
		const { tour } = await loadTour();
		tour.setStops(['mainau', 'ghost-place', 'pfaender']);
		expect([...tour.stops]).toEqual(['mainau', 'pfaender']);
		expect(stored('tour-stops')).toEqual(['mainau', 'pfaender']);
	});

	it('moves stops up and down', async () => {
		const { tour } = await loadTour();
		tour.setStops(['mainau', 'pfaender', 'zeppelin-museum']);

		tour.move('pfaender', -1);
		expect([...tour.stops]).toEqual(['pfaender', 'mainau', 'zeppelin-museum']);
		expect(stored('tour-stops')).toEqual(['pfaender', 'mainau', 'zeppelin-museum']);

		tour.move('pfaender', 1);
		expect([...tour.stops]).toEqual(['mainau', 'pfaender', 'zeppelin-museum']);
	});

	it('ignores moves beyond the ends or for unknown ids', async () => {
		const { tour } = await loadTour();
		tour.setStops(['mainau', 'pfaender']);

		tour.move('mainau', -1);
		tour.move('pfaender', 1);
		tour.move('ghost-place', 1);
		expect([...tour.stops]).toEqual(['mainau', 'pfaender']);
	});

	it('removes a single stop and clears the whole tour', async () => {
		const { tour } = await loadTour();
		tour.setStops(['mainau', 'pfaender']);

		tour.remove('mainau');
		expect([...tour.stops]).toEqual(['pfaender']);

		tour.clear();
		expect(tour.count).toBe(0);
		expect(stored('tour-stops')).toEqual([]);
	});

	it('persists the travel mode across a reload', async () => {
		const { tour } = await loadTour();
		tour.setMode('bike');
		expect(storage.storage.getItem('tour-mode')).toBe('bike');

		vi.resetModules();
		const reloaded = await loadTour();
		expect(reloaded.tour.mode).toBe('bike');
	});

	it('falls back to walk for an unknown stored mode', async () => {
		storage.storage.setItem('tour-mode', 'rocket');
		const { tour } = await loadTour();
		expect(tour.mode).toBe('walk');
	});

	it('resolves the plan in stop order', async () => {
		const { tour } = await loadTour();
		tour.setStops(['pfaender', 'mainau']);
		expect(tour.plan.map((location) => location.id)).toEqual(['pfaender', 'mainau']);
	});

	it('builds a route URL with waypoints', async () => {
		const { tourRouteUrl } = await loadTour();
		const { locations } = await import('#lib/data/locations');
		const stops = ['mainau', 'pfaender', 'zeppelin-museum'].map((id) =>
			locations.find((location) => location.id === id)!
		);
		const url = tourRouteUrl(stops, 'bike');
		expect(url).toContain('travelmode=bicycling');
		expect(url).toContain('origin=47.7062,9.1916');
		expect(url).toContain('destination=47.6508,9.4832');
		expect(url).toContain('waypoints=47.5074,9.7802');
	});
});

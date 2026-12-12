import { describe, expect, it } from 'vitest';
import { haversineDistanceKm } from '#lib/geo';

const konstanz: [number, number] = [47.6605, 9.1775];
const friedrichshafen: [number, number] = [47.6508, 9.4832];

describe('haversineDistanceKm', () => {
	it('is zero between a point and itself', () => {
		expect(haversineDistanceKm(konstanz, konstanz)).toBe(0);
	});

	it('is symmetric', () => {
		const there = haversineDistanceKm(konstanz, friedrichshafen);
		const back = haversineDistanceKm(friedrichshafen, konstanz);
		expect(there).toBeCloseTo(back, 10);
	});

	it('knows the distance between Konstanz and Friedrichshafen', () => {
		const km = haversineDistanceKm(konstanz, friedrichshafen);
		// Roughly 24 km across the lake.
		expect(km).toBeGreaterThan(20);
		expect(km).toBeLessThan(30);
	});

	it('is never negative for nearby points', () => {
		const km = haversineDistanceKm([47.66, 9.18], [47.661, 9.181]);
		expect(km).toBeGreaterThan(0);
		expect(km).toBeLessThan(1);
	});

	it('measures a quarter of the equator correctly', () => {
		expect(haversineDistanceKm([0, 0], [0, 90])).toBeCloseTo((Math.PI * 6371) / 2, 6);
	});

	it('measures antipodal points as half the circumference', () => {
		expect(haversineDistanceKm([0, 0], [0, 180])).toBeCloseTo(Math.PI * 6371, 6);
	});
});

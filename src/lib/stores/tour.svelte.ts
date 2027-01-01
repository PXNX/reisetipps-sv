import { locations } from '#lib/data/locations';
import type { Location } from '#lib/data/types';
import { tourState, type TourMode } from './tourState.svelte';

export type { TourMode };

const knownIds = new Set(locations.map((location) => location.id));

// Stored ids can outlive the place they point at, e.g. after a rebuild. Only this module knows
// the dataset, so drop the stale ids the first time it loads.
for (const id of [...tourState.stops]) {
	if (!knownIds.has(id)) tourState.stops.delete(id);
}

/**
 * The reader's tour with the place dataset attached. The layout badge reads tourState instead,
 * so the places chunk only loads where places are shown (or once a tour actually has stops).
 */
export const tour = {
	get stops() {
		return tourState.stops;
	},

	get mode(): TourMode {
		return tourState.mode;
	},

	get count(): number {
		return tourState.count;
	},

	/** The stops in order, resolved against the current location list. */
	get plan(): Location[] {
		const byId = new Map(locations.map((location) => [location.id, location]));
		return [...tourState.stops].flatMap((id) => {
			const location = byId.get(id);
			return location ? [location] : [];
		});
	},

	has: (id: string) => tourState.has(id),
	toggle: (id: string) => tourState.toggle(id),
	remove: (id: string) => tourState.remove(id),
	move: (id: string, direction: -1 | 1) => tourState.move(id, direction),
	clear: () => tourState.clear(),
	setMode: (mode: TourMode) => tourState.setMode(mode),

	/** Replaces the whole plan, e.g. when a shared link is opened. Unknown ids are ignored. */
	setStops(ids: string[]) {
		tourState.replaceStops(ids.filter((id) => knownIds.has(id)));
	}
};

/** A Google Maps directions link with every stop as a waypoint, on foot or by bike. */
export function tourRouteUrl(stops: Location[], mode: TourMode): string {
	if (stops.length === 0) return '';
	const point = (location: Location) => `${location.coordinates[0]},${location.coordinates[1]}`;
	const query = [`api=1`, `travelmode=${mode === 'bike' ? 'bicycling' : 'walking'}`];
	if (stops.length === 1) {
		query.push(`destination=${point(stops[0])}`);
	} else {
		query.push(`origin=${point(stops[0])}`);
		query.push(`destination=${point(stops[stops.length - 1])}`);
		const middle = stops.slice(1, -1);
		if (middle.length > 0) query.push(`waypoints=${middle.map(point).join('%7C')}`);
	}
	return `https://www.google.com/maps/dir/?${query.join('&')}`;
}

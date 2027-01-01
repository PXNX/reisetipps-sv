import { browser } from '$app/env';
import { SvelteSet } from 'svelte/reactivity';

export type TourMode = 'walk' | 'bike';

const STOPS_KEY = 'tour-stops';
const MODE_KEY = 'tour-mode';

function loadStops(): SvelteSet<string> {
	if (!browser) return new SvelteSet();
	try {
		const raw = localStorage.getItem(STOPS_KEY);
		return raw ? new SvelteSet(JSON.parse(raw) as string[]) : new SvelteSet();
	} catch {
		return new SvelteSet();
	}
}

function loadMode(): TourMode {
	if (!browser) return 'walk';
	try {
		return localStorage.getItem(MODE_KEY) === 'bike' ? 'bike' : 'walk';
	} catch {
		return 'walk';
	}
}

function saveStops(stops: SvelteSet<string>) {
	if (!browser) return;
	localStorage.setItem(STOPS_KEY, JSON.stringify([...stops]));
}

/**
 * The reader's own tour without the place dataset: the ordered stop ids and the travel mode.
 * The layout reads its badge and tour icon from here, so the places dataset stays out of every
 * page that does not show places. tour.svelte.ts resolves the ids to places.
 */
class TourState {
	stops = loadStops();
	mode = $state<TourMode>(loadMode());

	get count(): number {
		return this.stops.size;
	}

	has(id: string): boolean {
		return this.stops.has(id);
	}

	toggle(id: string) {
		if (this.stops.has(id)) this.stops.delete(id);
		else this.stops.add(id);
		saveStops(this.stops);
	}

	remove(id: string) {
		this.stops.delete(id);
		saveStops(this.stops);
	}

	/** Replaces the whole plan with ids that were already checked against the dataset. */
	replaceStops(ids: string[]) {
		this.stops.clear();
		for (const id of ids) this.stops.add(id);
		saveStops(this.stops);
	}

	move(id: string, direction: -1 | 1) {
		const order = [...this.stops];
		const index = order.indexOf(id);
		const target = index + direction;
		if (index < 0 || target < 0 || target >= order.length) return;
		[order[index], order[target]] = [order[target], order[index]];
		this.stops.clear();
		for (const stop of order) this.stops.add(stop);
		saveStops(this.stops);
	}

	clear() {
		this.stops.clear();
		saveStops(this.stops);
	}

	setMode(mode: TourMode) {
		this.mode = mode;
		if (browser) localStorage.setItem(MODE_KEY, mode);
	}
}

export const tourState = new TourState();

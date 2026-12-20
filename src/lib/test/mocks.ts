/**
 * Reusable fixtures and browser mocks for the unit tests. Every mock installs itself on
 * `globalThis` (or on `navigator`) and hands back a restore function, so one test can never
 * leak state into the next.
 */
import type { Location, LocationImage } from '#lib/data/types';

// ---------------------------------------------------------------------------
// Place fixtures
// ---------------------------------------------------------------------------

function photo(
	url: string,
	de: string,
	en: string,
	attribution = '© Testfoto, CC BY-SA 4.0, via Wikimedia Commons'
): LocationImage {
	return { url, alt: { de, en }, attribution };
}

/** A cover photo plus a two-image gallery, all pointing at bundled location photos. */
function photos(
	slug: string,
	de: string,
	en: string,
	attribution: string
): Pick<Location, 'image' | 'images'> {
	const cover = photo(`/images/locations/mock/${slug}-1.jpg`, de, en, attribution);
	return {
		image: cover,
		images: [
			cover,
			photo(`/images/locations/mock/${slug}-2.jpg`, `${de} (Detail)`, `${en} (detail)`, attribution)
		]
	};
}

/**
 * A fully populated location for tests. Every field is present, so a test only has to
 * override what it actually cares about.
 */
export function makeLocation(overrides: Partial<Location> = {}): Location {
	return {
		id: 'mock-konstanz-hafen',
		coordinates: [47.6605, 9.1775],
		categories: ['culture'],
		duration: ['short'],
		nearestStation: 'Konstanz',
		name: { de: 'Mock-Hafen Konstanz', en: 'Mock Harbour Konstanz' },
		teaser: {
			de: 'Ein Testort am Konstanzer Hafen.',
			en: 'A test place at the Konstanz harbour.'
		},
		description: {
			de: 'Beschreibung des Testorts mit Blick auf den See.',
			en: 'Description of the test place with a view of the lake.'
		},
		tip: {
			de: 'Am besten mit dem Schiff anreisen.',
			en: 'Best reached by boat.'
		},
		openingHours: { de: 'täglich 9:00–18:00', en: 'daily 9am–6pm' },
		url: 'https://example.com/mock-konstanz-hafen',
		...photos(
			'mock-konstanz-hafen',
			'Der Mock-Hafen in Konstanz',
			'The mock harbour in Konstanz',
			'© Mockfoto, CC BY-SA 4.0, via Wikimedia Commons'
		),
		...overrides
	};
}

/** Five plausible places around Lake Constance, each fully populated. */
export const mockLocations: Location[] = [
	makeLocation({
		id: 'mock-konstanz-hafen',
		coordinates: [47.6605, 9.1775],
		categories: ['culture', 'history'],
		duration: ['short', 'medium'],
		nearestStation: 'Konstanz',
		name: { de: 'Mock-Hafen Konstanz', en: 'Mock Harbour Konstanz' },
		...photos(
			'mock-konstanz-hafen',
			'Der Hafen von Konstanz mit Segelbooten',
			'Konstanz harbour with sailing boats',
			'© Mockfoto, CC BY-SA 4.0, via Wikimedia Commons'
		)
	}),
	makeLocation({
		id: 'mock-meersburg-weinberg',
		coordinates: [47.6938, 9.2707],
		categories: ['culinary', 'drinks'],
		duration: ['medium'],
		nearestStation: 'Konstanz',
		name: { de: 'Mock-Weinberg Meersburg', en: 'Mock Vineyard Meersburg' },
		teaser: {
			de: 'Reben über dem See mit kleiner Weinstube.',
			en: 'Vines above the lake with a small wine tavern.'
		},
		description: {
			de: 'Steile Rebhänge oberhalb von Meersburg, im Herbst mit Blick auf den See.',
			en: 'Steep vineyard slopes above Meersburg, with lake views in autumn.'
		},
		tip: {
			de: 'Mit der Fähre ab Konstanz anreisen.',
			en: 'Arrive by ferry from Konstanz.'
		},
		openingHours: { de: 'Mi–So 12:00–20:00', en: 'Wed–Sun noon–8pm' },
		url: 'https://example.com/mock-meersburg-weinberg',
		...photos(
			'mock-meersburg-weinberg',
			'Weinberge über Meersburg',
			'Vineyards above Meersburg',
			'© Mockfoto, CC BY-SA 4.0, via Wikimedia Commons'
		)
	}),
	makeLocation({
		id: 'mock-lindau-leuchtturm',
		coordinates: [47.5466, 9.6832],
		categories: ['viewpoint', 'history'],
		duration: ['short'],
		nearestStation: 'Lindau-Insel',
		name: { de: 'Mock-Leuchtturm Lindau', en: 'Mock Lighthouse Lindau' },
		teaser: {
			de: 'Hafeneinfahrt mit Löwe und Leuchtturm.',
			en: 'Harbour entrance with lion and lighthouse.'
		},
		description: {
			de: 'Der kleine Leuchtturm am Lindauer Hafen, direkt gegenüber dem bayerischen Löwen.',
			en: 'The small lighthouse at Lindau harbour, right opposite the Bavarian lion.'
		},
		tip: {
			de: 'Vom Bahnhof in fünf Minuten zu Fuß erreichbar.',
			en: 'A five-minute walk from the station.'
		},
		openingHours: { de: 'täglich 10:00–17:00', en: 'daily 10am–5pm' },
		url: 'https://example.com/mock-lindau-leuchtturm',
		...photos(
			'mock-lindau-leuchtturm',
			'Leuchtturm und Löwe am Lindauer Hafen',
			'Lighthouse and lion at Lindau harbour',
			'© Mockfoto, CC0, via Wikimedia Commons'
		)
	}),
	makeLocation({
		id: 'mock-bregenz-ufer',
		coordinates: [47.505, 9.7473],
		categories: ['nature', 'culture'],
		duration: ['medium', 'long'],
		nearestStation: 'Bregenz',
		name: { de: 'Mock-Uferpromenade Bregenz', en: 'Mock Lakeside Promenade Bregenz' },
		teaser: {
			de: 'Lange Uferpromenade mit Blick auf die Alpen.',
			en: 'A long lakeside promenade with Alpine views.'
		},
		description: {
			de: 'Vom Bahnhof Bregenz zieht sich die Promenade am Bodensee entlang bis zur Kunsthausbucht.',
			en: 'From Bregenz station the promenade follows Lake Constance to the Kunsthaus bay.'
		},
		tip: {
			de: 'Am Abend ist die Promenade am schönsten.',
			en: 'The promenade is prettiest in the evening.'
		},
		openingHours: { de: 'ganzjährig geöffnet', en: 'open all year' },
		url: 'https://example.com/mock-bregenz-ufer',
		...photos(
			'mock-bregenz-ufer',
			'Die Uferpromenade in Bregenz',
			'The lakeside promenade in Bregenz',
			'© Mockfoto, CC BY 3.0, via Wikimedia Commons'
		)
	}),
	makeLocation({
		id: 'mock-friedrichshafen-zeppelin',
		coordinates: [47.6508, 9.4832],
		categories: ['technology', 'history'],
		duration: ['medium'],
		nearestStation: 'Friedrichshafen Hafen',
		name: { de: 'Mock-Zeppelinmuseum Friedrichshafen', en: 'Mock Zeppelin Museum Friedrichshafen' },
		teaser: {
			de: 'Luftschiffgeschichte direkt am Hafen.',
			en: 'Airship history right at the harbour.'
		},
		description: {
			de: 'Ein kleines Testmuseum im ehemaligen Hafenbahnhof mit begehbarer Luftschiffkabine.',
			en: 'A small test museum in the former harbour station with a walk-through airship cabin.'
		},
		tip: {
			de: 'Ideal bei kurzer Wartezeit auf die Fähre.',
			en: 'Ideal while waiting for a ferry connection.'
		},
		openingHours: { de: 'Di–So 10:00–17:00', en: 'Tue–Sun 10am–5pm' },
		url: 'https://example.com/mock-friedrichshafen-zeppelin',
		...photos(
			'mock-friedrichshafen-zeppelin',
			'Ausstellungshalle des Mock-Zeppelinmuseums',
			'Exhibition hall of the mock Zeppelin museum',
			'© Mockfoto, CC BY-SA 4.0, via Wikimedia Commons'
		)
	})
];

// ---------------------------------------------------------------------------
// Global helpers
// ---------------------------------------------------------------------------

/** Installs a value on globalThis and returns a function that puts the old state back. */
function installGlobal(key: string, value: unknown): () => void {
	const target = globalThis as unknown as Record<string, unknown>;
	const descriptor = Object.getOwnPropertyDescriptor(target, key);
	Object.defineProperty(target, key, { configurable: true, writable: true, value });
	return () => {
		if (descriptor) Object.defineProperty(target, key, descriptor);
		else delete target[key];
	};
}

/** Installs a property on `navigator`, creating the navigator object in plain Node if needed. */
function installNavigatorProperty(key: string, value: unknown): () => void {
	const target = globalThis as unknown as Record<string, unknown>;
	const hadNavigator = 'navigator' in target;
	if (!hadNavigator) target.navigator = {};
	const navigator = target.navigator as Record<string, unknown>;
	const descriptor = Object.getOwnPropertyDescriptor(navigator, key);
	Object.defineProperty(navigator, key, { configurable: true, writable: true, value });
	return () => {
		if (descriptor) Object.defineProperty(navigator, key, descriptor);
		else delete navigator[key];
		if (!hadNavigator) delete target.navigator;
	};
}

// ---------------------------------------------------------------------------
// localStorage
// ---------------------------------------------------------------------------

export interface MockLocalStorage {
	storage: Storage;
	restore: () => void;
}

class MemoryStorage implements Storage {
	private items = new Map<string, string>();

	get length(): number {
		return this.items.size;
	}

	clear(): void {
		this.items.clear();
	}

	getItem(key: string): string | null {
		return this.items.get(key) ?? null;
	}

	key(index: number): string | null {
		return [...this.items.keys()][index] ?? null;
	}

	removeItem(key: string): void {
		this.items.delete(key);
	}

	setItem(key: string, value: string): void {
		this.items.set(key, String(value));
	}
}

/** Installs an in-memory Storage on globalThis; works in the node test environment. */
export function mockLocalStorage(): MockLocalStorage {
	const storage = new MemoryStorage();
	const restore = installGlobal('localStorage', storage);
	return { storage, restore };
}

// ---------------------------------------------------------------------------
// matchMedia
// ---------------------------------------------------------------------------

export interface MockMatchMedia {
	matchMedia: typeof globalThis.matchMedia;
	restore: () => void;
}

export function mockMatchMedia(matches = false): MockMatchMedia {
	const matchMedia = (query: string): MediaQueryList => {
		const listeners = new Set<EventListenerOrEventListenerObject>();
		return {
			matches,
			media: query,
			onchange: null,
			addEventListener: (_type: string, listener: EventListenerOrEventListenerObject | null) => {
				if (listener) listeners.add(listener);
			},
			removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject | null) => {
				if (listener) listeners.delete(listener);
			},
			addListener: (listener: ((event: MediaQueryListEvent) => void) | null) => {
				if (listener) listeners.add(listener as EventListener);
			},
			removeListener: (listener: ((event: MediaQueryListEvent) => void) | null) => {
				if (listener) listeners.delete(listener as EventListener);
			},
			dispatchEvent: (event: Event): boolean => {
				for (const listener of listeners) {
					if (typeof listener === 'function') listener(event);
					else listener.handleEvent(event);
				}
				return true;
			}
		} as MediaQueryList;
	};
	const restore = installGlobal('matchMedia', matchMedia);
	return { matchMedia: matchMedia as typeof globalThis.matchMedia, restore };
}

// ---------------------------------------------------------------------------
// Geolocation
// ---------------------------------------------------------------------------

export interface MockCoordinates {
	latitude: number;
	longitude: number;
	accuracy?: number;
}

export interface MockGeolocationError {
	code: number;
	message: string;
}

export interface MockGeolocation {
	geolocation: Geolocation;
	restore: () => void;
}

function toPosition(coords: MockCoordinates): GeolocationPosition {
	const timestamp = Date.now();
	return {
		coords: {
			latitude: coords.latitude,
			longitude: coords.longitude,
			accuracy: coords.accuracy ?? 10,
			altitude: null,
			altitudeAccuracy: null,
			heading: null,
			speed: null,
			toJSON: () => ({ latitude: coords.latitude, longitude: coords.longitude })
		},
		timestamp,
		toJSON: () => ({ timestamp })
	};
}

function toPositionError(error: MockGeolocationError): GeolocationPositionError {
	return {
		code: error.code,
		message: error.message,
		PERMISSION_DENIED: 1,
		POSITION_UNAVAILABLE: 2,
		TIMEOUT: 3
	};
}

export function mockGeolocation(result: MockCoordinates | MockGeolocationError): MockGeolocation {
	const notify = (
		success?: ((position: GeolocationPosition) => void) | null,
		error?: ((error: GeolocationPositionError) => void) | null
	) => {
		if ('code' in result) error?.(toPositionError(result));
		else success?.(toPosition(result));
	};

	const geolocation: Geolocation = {
		getCurrentPosition: (success, error) => notify(success, error),
		watchPosition: (success, error) => {
			notify(success, error);
			return 1;
		},
		clearWatch: () => {}
	};
	const restore = installNavigatorProperty('geolocation', geolocation);
	return { geolocation, restore };
}

// ---------------------------------------------------------------------------
// Clipboard and Web Share
// ---------------------------------------------------------------------------

export interface MockClipboard {
	clipboard: Clipboard;
	writes: string[];
	restore: () => void;
}

export function mockClipboard(): MockClipboard {
	const writes: string[] = [];
	let content = '';
	const clipboard = {
		writeText: async (text: string) => {
			writes.push(text);
			content = text;
		},
		readText: async () => content
	} as unknown as Clipboard;
	const restore = installNavigatorProperty('clipboard', clipboard);
	return { clipboard, writes, restore };
}

export interface ShareCall {
	title?: string;
	text?: string;
	url?: string;
}

export interface MockShare {
	share: (data?: ShareData) => Promise<void>;
	calls: ShareCall[];
	restore: () => void;
}

export function mockShare(): MockShare {
	const calls: ShareCall[] = [];
	const share = async (data: ShareData = {}) => {
		calls.push({ title: data.title, text: data.text, url: data.url });
	};
	const restore = installNavigatorProperty('share', share);
	return { share, calls, restore };
}

// ---------------------------------------------------------------------------
// Canvas (postcard renderer)
// ---------------------------------------------------------------------------

export interface CanvasCall {
	method: string;
	args: unknown[];
}

export interface MockCanvas {
	canvas: HTMLCanvasElement;
	context: CanvasRenderingContext2D;
	texts: string[];
	calls: CanvasCall[];
	restore: () => void;
}

/** A minimal 2D context that records calls, plus canvases whose toBlob yields a PNG Blob. */
export function mockCanvas(): MockCanvas {
	const calls: CanvasCall[] = [];
	const texts: string[] = [];
	const record = (method: string, args: unknown[]) => calls.push({ method, args });

	function makeContext(): CanvasRenderingContext2D {
		const gradient = {
			addColorStop: (offset: number, color: string) => record('addColorStop', [offset, color])
		};
		const context = {
			fillStyle: '',
			strokeStyle: '',
			lineWidth: 1,
			font: '',
			textAlign: 'left',
			textBaseline: 'alphabetic',
			globalAlpha: 1,
			globalCompositeOperation: 'source-over',
			measureText: (text: string) => ({ width: text.length * 20 }) as TextMetrics,
			fillText: (text: string, x: number, y: number) => {
				texts.push(text);
				record('fillText', [text, x, y]);
			},
			strokeText: (text: string, x: number, y: number) => record('strokeText', [text, x, y]),
			fillRect: (...args: number[]) => record('fillRect', args),
			strokeRect: (...args: number[]) => record('strokeRect', args),
			clearRect: (...args: number[]) => record('clearRect', args),
			drawImage: (...args: unknown[]) => record('drawImage', args),
			createLinearGradient: (...args: number[]) => {
				record('createLinearGradient', args);
				return gradient;
			},
			createRadialGradient: (...args: number[]) => {
				record('createRadialGradient', args);
				return gradient;
			}
		} as unknown as CanvasRenderingContext2D;
		for (const method of [
			'save',
			'restore',
			'beginPath',
			'closePath',
			'moveTo',
			'lineTo',
			'quadraticCurveTo',
			'bezierCurveTo',
			'arc',
			'arcTo',
			'ellipse',
			'rect',
			'fill',
			'stroke',
			'clip',
			'translate',
			'rotate',
			'scale',
			'setTransform',
			'setLineDash'
		]) {
			(context as unknown as Record<string, unknown>)[method] = (...args: unknown[]) =>
				record(method, args);
		}
		return context;
	}

	function makeCanvas(): HTMLCanvasElement {
		const context = makeContext();
		return {
			width: 0,
			height: 0,
			getContext: (kind: string) => (kind === '2d' ? context : null),
			toBlob: (callback: BlobCallback, type?: string) => {
				callback(new Blob(['postcard'], { type: type ?? 'image/png' }));
			}
		} as unknown as HTMLCanvasElement;
	}

	const canvas = makeCanvas();
	const documentMock = {
		createElement: (tag: string) => {
			if (tag === 'canvas') return makeCanvas();
			throw new Error(`mockCanvas does not create <${tag}> elements`);
		}
	} as unknown as Document;

	const restore = installGlobal('document', documentMock);
	return {
		canvas,
		context: canvas.getContext('2d') as CanvasRenderingContext2D,
		texts,
		calls,
		restore
	};
}

// ---------------------------------------------------------------------------
// Image
// ---------------------------------------------------------------------------

export interface MockImageElement {
	width: number;
	height: number;
	naturalWidth: number;
	naturalHeight: number;
	crossOrigin: string | null;
	onload: (() => void) | null;
	onerror: (() => void) | null;
	src: string;
}

export interface MockImage {
	Image: typeof globalThis.Image;
	instances: MockImageElement[];
	restore: () => void;
}

/** An Image replacement whose `src` setter reports the given dimensions via onload. */
export function mockImage(width = 1600, height = 1200): MockImage {
	const instances: MockImageElement[] = [];

	class ImageMock {
		width = 0;
		height = 0;
		naturalWidth = 0;
		naturalHeight = 0;
		crossOrigin: string | null = null;
		onload: (() => void) | null = null;
		onerror: (() => void) | null = null;
		private source = '';

		constructor() {
			instances.push(this);
		}

		get src(): string {
			return this.source;
		}

		set src(value: string) {
			this.source = value;
			this.width = width;
			this.height = height;
			this.naturalWidth = width;
			this.naturalHeight = height;
			this.onload?.();
		}
	}

	const restore = installGlobal('Image', ImageMock);
	return { Image: ImageMock as unknown as typeof globalThis.Image, instances, restore };
}

/**
 * Search that understands how people actually talk about a day out: they type "Käse", "cheese",
 * "Aussicht" or make a small typo. Everything is normalised once per place, so typing stays quick.
 */
import { categoryLabel, durationLabel } from '#lib/categories';
import type { Location } from '#lib/data/types';

type Locale = 'de' | 'en';

/** Lowercase, strip accents and punctuation, and treat ß like ss. */
export function normalizeText(value: string): string {
	return value
		.toLocaleLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/ß/g, 'ss')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

/** Groups of everyday words that should lead to the same places. */
const synonymGroups = [
	['kase', 'kaseladele', 'cheese', 'kaese'],
	['wein', 'weingut', 'weine', 'wine', 'winzer'],
	['metzgerei', 'butcher', 'fleisch', 'wurst', 'metzger'],
	['aussicht', 'ausblick', 'view', 'viewpoint', 'blick', 'panorama'],
	['museum', 'kultur', 'culture', 'ausstellung', 'galerie'],
	['schloss', 'castle', 'burg', 'ruine', 'ruins', 'palace'],
	['see', 'lake', 'ufer', 'strand', 'shore'],
	['wandern', 'hike', 'hiking', 'wanderung', 'trail'],
	['radeln', 'bike', 'cycling', 'fahrrad', 'bicycle'],
	['kaffee', 'coffee', 'cafe', 'café', 'backerei', 'bakery'],
	['eis', 'ice', 'icecream', 'eisdiele'],
	['bier', 'beer', 'brauerei', 'brewery'],
	['natur', 'nature', 'wald', 'forest', 'park'],
	['geschichte', 'history', 'historisch', 'denkmal'],
	['technik', 'technology', 'technologie'],
	['kinder', 'family', 'familie', 'kids'],
	['regen', 'rain', 'regenstag'],
	['bahn', 'train', 'zug', 'bahnhof', 'station']
];

const canonicalByTerm = new Map<string, string>();
for (const group of synonymGroups) {
	for (const term of group) canonicalByTerm.set(term, group[0]);
}
const expansionByTerm = new Map<string, string[]>();
for (const group of synonymGroups) {
	for (const term of group) expansionByTerm.set(term, group);
}

/**
 * Whether `a` and `b` are at most `allowed` edits apart. Only the diagonal band can pay off within
 * that budget, and a row whose cheapest cell already exceeds it can never recover, so most tokens
 * are rejected after a couple of cells instead of a full matrix.
 */
function withinEditDistance(a: string, b: string, allowed: number): boolean {
	if (Math.abs(a.length - b.length) > allowed) return false;
	const none = allowed + 1;
	let previous = new Array<number>(b.length + 1).fill(none);
	for (let j = 0; j <= Math.min(b.length, allowed); j++) previous[j] = j;
	for (let i = 1; i <= a.length; i++) {
		const current = new Array<number>(b.length + 1).fill(none);
		let rowMin = none;
		const from = Math.max(1, i - allowed);
		const to = Math.min(b.length, i + allowed);
		if (i <= allowed) {
			current[0] = i;
			rowMin = i;
		}
		for (let j = from; j <= to; j++) {
			const value = Math.min(
				current[j - 1] + 1,
				previous[j] + 1,
				previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
			);
			current[j] = value;
			if (value < rowMin) rowMin = value;
		}
		if (rowMin > allowed) return false;
		previous = current;
	}
	return previous[b.length] <= allowed;
}

/** Short words must match exactly; longer ones may have one or two letters wrong. */
function closeEnough(a: string, b: string): boolean {
	if (a === b) return true;
	if (a.length >= 3 && b.startsWith(a)) return true;
	const allowed = a.length >= 6 ? 2 : a.length >= 4 ? 1 : 0;
	return allowed > 0 && withinEditDistance(a, b, allowed);
}

const haystackCache = new Map<string, string>();
const tokenCache = new Map<string, string[]>();

function haystackFor(location: Location, locale: Locale): string {
	const key = `${locale}:${location.id}`;
	let cached = haystackCache.get(key);
	if (cached === undefined) {
		cached = normalizeText(
			[
				location.name.de,
				location.name.en,
				location.teaser.de,
				location.teaser.en,
				location.description.de,
				location.description.en,
				location.tip.de,
				location.tip.en,
				location.nearestStation,
				...location.categories.flatMap((category) => [category, categoryLabel(category)]),
				...location.duration.map((duration) => durationLabel(duration))
			].join(' ')
		);
		haystackCache.set(key, cached);
	}
	return cached;
}

function tokensFor(haystack: string): string[] {
	let cached = tokenCache.get(haystack);
	if (cached === undefined) {
		cached = haystack.split(' ').filter(Boolean);
		tokenCache.set(haystack, cached);
	}
	return cached;
}

function expandedTerms(token: string): string[] {
	const canonical = canonicalByTerm.get(token);
	return canonical ? (expansionByTerm.get(canonical) ?? [token]) : [token];
}

type PreparedQuery = { needle: string; parts: string[][] };

/**
 * Every location in one pass searches the same query, so the normalised needle and its synonym
 * expansions are prepared once and reused instead of per location.
 */
let prepared: PreparedQuery | null = null;
function prepareQuery(query: string): PreparedQuery {
	const needle = normalizeText(query);
	if (prepared?.needle !== needle) {
		prepared = {
			needle,
			parts: needle
				.split(' ')
				.filter(Boolean)
				.map((part) => expandedTerms(part))
		};
	}
	return prepared;
}

/** True when the query matches the place directly, through a synonym, or with a small typo. */
export function matchesQuery(location: Location, query: string, locale: Locale): boolean {
	const { needle, parts } = prepareQuery(query);
	if (!needle) return true;
	const haystack = haystackFor(location, locale);
	if (haystack.includes(needle)) return true;

	const tokens = tokensFor(haystack);
	return parts.every((terms) => {
		for (const term of terms) {
			if (tokens.some((token) => closeEnough(term, token))) return true;
		}
		return false;
	});
}

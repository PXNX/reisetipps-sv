import { page } from '$app/state';
import { getLocale, type Locale } from '#lib/paraglide/runtime';
import type { LocalizedText } from './data/types';

/** Set only when the reader explicitly picks a language in Settings. */
export const LOCALE_CHOICE_KEY = 'locale-choice-made';

/** Reads the active locale, tracking `page.url` so callers re-run on navigation. */
export function currentLocale(): Locale {
	// Reading page.url keeps callers reactive across navigation.
	// eslint-disable-next-line @typescript-eslint/no-unused-expressions
	page.url;
	return getLocale();
}

export function localize(text: LocalizedText): string {
	return text[currentLocale() as 'de' | 'en'] ?? text.de;
}

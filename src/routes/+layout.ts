import { browser } from '$app/env';
import { getLocale } from '#lib/paraglide/runtime';
import type { LayoutLoad } from './$types';

export const prerender = true;

export const load: LayoutLoad = () => {
	// The locale comes from storage or the browser language, not the URL. The
	// prerendered HTML is German, so <html lang> follows the runtime locale here.
	if (browser) document.documentElement.lang = getLocale();
};

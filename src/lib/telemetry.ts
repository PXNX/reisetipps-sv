import { browser, dev } from '$app/env';
import { inject, track } from '@vercel/analytics';

/**
 * Anonymous, cookieless usage counting. The framework-agnostic injector is used on purpose: the
 * SvelteKit helper still imports `$app/stores`, which SvelteKit 3 removed, and its subscription
 * threw at startup - which silently stopped the whole app from hydrating in production builds.
 * The script comes from this app's own domain, stores nothing on the device, and never sees the
 * wishlist, visited marks or a position. Nothing is sent from a local dev build.
 */
const active = browser && !dev;

if (active) {
	inject({ mode: 'production' });
}

export type TelemetryProperties = Record<string, string | number | boolean | null>;

/** Counts one interaction, e.g. which feature was opened. Values are feature facts only. */
export function trackEvent(name: string, properties: TelemetryProperties = {}) {
	if (dev && browser) {
		// In development, show what would be sent without contacting Vercel.
		console.debug('[telemetry]', name, properties);
		return;
	}
	if (!active) return;
	track(name, properties);
}

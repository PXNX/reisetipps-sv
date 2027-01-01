import type { Category } from './data/types';
import { placeholderImage } from './placeholderImage';

const ORIGINALS = '/images/locations/';

type PhotoSize = 'thumbs' | 'medium' | 'large';

/** Width cap of each generated copy, in px (see scripts/generate-photo-sizes.ts). */
const widths = { thumbs: 144, medium: 900, large: 1600 } as const;

/** Smaller copy of a bundled photo (see scripts/generate-photo-sizes.ts); other URLs pass through. */
function resized(url: string, size: PhotoSize): string {
	if (!url.startsWith(ORIGINALS)) return url;
	return `/images/${size}/${url.slice(ORIGINALS.length).replace(/\.[^./]+$/, '.webp')}`;
}

/** The path below /images/locations/ for any copy of a bundled photo, or null. */
function photoPath(url: string): string | null {
	const match = /^\/images\/(?:locations|thumbs|medium|large)\/(.+)\.[^./]+$/.exec(url);
	return match ? match[1] : null;
}

/** A small square image for list rows, so a list never downloads full-size photos. */
export function thumbnail(location: { image?: { url: string }; categories: Category[] }): string {
	return location.image
		? resized(location.image.url, 'thumbs')
		: placeholderImage(location.categories);
}

/** A screen-sized photo for the top of a place. */
export function mediumPhoto(url: string): string {
	return resized(url, 'medium');
}

/** A lightbox-sized photo for the gallery; the original stays for downloads and postcards. */
export function largePhoto(url: string): string {
	return resized(url, 'large');
}

/**
 * A width-descriptor srcset for the medium and large copies of a bundled photo,
 * so a narrow screen can take the 900 px copy instead of the 1600 px one.
 * Empty for URLs that are not bundled photos (placeholders, remote images).
 */
export function photoSrcSet(url: string): string {
	const path = photoPath(url);
	if (!path) return '';
	return (['medium', 'large'] as const)
		.map((size) => `/images/${size}/${path}.webp ${widths[size]}w`)
		.join(', ');
}

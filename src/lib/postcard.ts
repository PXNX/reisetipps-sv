/**
 * Draws a little postcard from the lake on a canvas: a matted photo, a perforated stamp with a
 * postmark, the place as a caption and the reader's note in a handwritten style. Local photos
 * are same-origin, so the result can be shared or downloaded without tainting the canvas.
 */
import type { Location } from '#lib/data/types';
import { categoryLabel } from '#lib/categories';
import { mediumPhoto } from '#lib/photos';
import { placeholderImage } from '#lib/placeholderImage';

type Locale = 'de' | 'en';

/** A portrait card, close to a real postcard and easy to share in chats and stories. */
const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 96;

const PHOTO = { x: 104, y: 104, width: 872, height: 660 };
const MATTE = 20;

/** Warm paper against the app's deep blue reads as a keepsake rather than a screenshot. */
const PAPER = '#f7f0e1';
const INK = '#0e2a3d';
const SOFT_INK = 'rgba(14, 42, 61, 0.62)';
const NOTE_INK = '#2a536a';
const RULE = 'rgba(14, 42, 61, 0.16)';
const TERRACOTTA = '#b4552d';
const AMBER = '#d99a4e';
const POSTMARK_INK = 'rgba(58, 84, 104, 0.72)';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image();
		image.crossOrigin = 'anonymous';
		image.onload = () => resolve(image);
		image.onerror = () => reject(new Error('image failed'));
		image.src = src;
	});
}

function wrap(
	ctx: CanvasRenderingContext2D,
	text: string,
	maxWidth: number,
	maxLines: number
): string[] {
	const words = text.split(/\s+/).filter(Boolean);
	const lines: string[] = [];
	let line = '';
	for (const word of words) {
		const candidate = line ? `${line} ${word}` : word;
		if (ctx.measureText(candidate).width > maxWidth && line) {
			lines.push(line);
			line = word;
			if (lines.length === maxLines) break;
		} else {
			line = candidate;
		}
	}
	if (line && lines.length < maxLines) lines.push(line);
	return lines;
}

/** Deterministic randomness: the paper grain must not shimmer when the note is retyped. */
function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 4294967296;
	};
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.fill();
}

/** A soft wave line, used in the stamp, the divider and the photo fallback. */
function wave(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	width: number,
	amplitude: number,
	periods = 2
) {
	ctx.beginPath();
	for (let step = 0; step <= width; step += 3) {
		const angle = (step / width) * Math.PI * 2 * periods;
		const wy = y + Math.sin(angle) * amplitude;
		if (step === 0) ctx.moveTo(x + step, wy);
		else ctx.lineTo(x + step, wy);
	}
	ctx.stroke();
}

/** Warm paper with a fine grain and a soft vignette. */
function paintPaper(ctx: CanvasRenderingContext2D) {
	ctx.fillStyle = PAPER;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	const random = seeded(38);
	for (let speck = 0; speck < 1600; speck++) {
		const size = random() < 0.15 ? 2 : 1;
		ctx.fillStyle = random() < 0.5 ? 'rgba(90, 62, 30, 0.05)' : 'rgba(255, 255, 255, 0.2)';
		ctx.fillRect(random() * WIDTH, random() * HEIGHT, size, size);
	}

	const vignette = ctx.createRadialGradient(
		WIDTH / 2,
		HEIGHT / 2,
		HEIGHT * 0.25,
		WIDTH / 2,
		HEIGHT / 2,
		HEIGHT * 0.75
	);
	vignette.addColorStop(0, 'rgba(80, 55, 20, 0)');
	vignette.addColorStop(1, 'rgba(80, 55, 20, 0.1)');
	ctx.fillStyle = vignette;
	ctx.fillRect(0, 0, WIDTH, HEIGHT);

	// Double hairline like an old printed card.
	ctx.strokeStyle = 'rgba(14, 42, 61, 0.3)';
	ctx.lineWidth = 1.5;
	ctx.strokeRect(30, 30, WIDTH - 60, HEIGHT - 60);
	ctx.strokeStyle = 'rgba(14, 42, 61, 0.13)';
	ctx.lineWidth = 1;
	ctx.strokeRect(38, 38, WIDTH - 76, HEIGHT - 76);
}

/** The photo in a white matte with a soft shadow, cover-cropped. */
function paintPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null) {
	ctx.save();
	ctx.shadowColor = 'rgba(20, 35, 50, 0.3)';
	ctx.shadowBlur = 26;
	ctx.shadowOffsetY = 10;
	ctx.fillStyle = '#fffdf8';
	ctx.fillRect(PHOTO.x - MATTE, PHOTO.y - MATTE, PHOTO.width + MATTE * 2, PHOTO.height + MATTE * 2);
	ctx.restore();

	ctx.save();
	ctx.beginPath();
	ctx.rect(PHOTO.x, PHOTO.y, PHOTO.width, PHOTO.height);
	ctx.clip();

	if (image && image.width > 0 && image.height > 0) {
		const scale = Math.max(PHOTO.width / image.width, PHOTO.height / image.height);
		const width = image.width * scale;
		const height = image.height * scale;
		ctx.drawImage(
			image,
			PHOTO.x + (PHOTO.width - width) / 2,
			PHOTO.y + (PHOTO.height - height) / 2,
			width,
			height
		);
	} else {
		const gradient = ctx.createLinearGradient(0, PHOTO.y, 0, PHOTO.y + PHOTO.height);
		gradient.addColorStop(0, '#16395a');
		gradient.addColorStop(1, '#62c3dd');
		ctx.fillStyle = gradient;
		ctx.fillRect(PHOTO.x, PHOTO.y, PHOTO.width, PHOTO.height);
		ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
		ctx.lineWidth = 3;
		for (let row = 0; row < 3; row++) {
			wave(ctx, PHOTO.x + 160, PHOTO.y + 420 + row * 40, PHOTO.width - 320, 10, 3);
		}
	}
	ctx.restore();

	ctx.strokeStyle = 'rgba(14, 42, 61, 0.22)';
	ctx.lineWidth = 1;
	ctx.strokeRect(PHOTO.x, PHOTO.y, PHOTO.width, PHOTO.height);
}

/** A perforated stamp with a tiny lake scene, drawn on its own canvas and placed askew. */
function paintStamp(ctx: CanvasRenderingContext2D) {
	const width = 150;
	const height = 186;
	const stamp = document.createElement('canvas');
	stamp.width = width;
	stamp.height = height;
	const sctx = stamp.getContext('2d');
	if (!sctx) return;

	sctx.fillStyle = '#fbf5e6';
	sctx.fillRect(0, 0, width, height);

	sctx.strokeStyle = TERRACOTTA;
	sctx.lineWidth = 2;
	sctx.strokeRect(11, 11, width - 22, height - 22);

	// A little Bodensee scene: sun, two hills, water.
	sctx.fillStyle = AMBER;
	dot(sctx, 76, 55, 16);
	sctx.fillStyle = '#2f6b5e';
	sctx.beginPath();
	sctx.moveTo(24, 118);
	sctx.lineTo(60, 76);
	sctx.lineTo(94, 118);
	sctx.closePath();
	sctx.fill();
	sctx.fillStyle = INK;
	sctx.beginPath();
	sctx.moveTo(68, 118);
	sctx.lineTo(104, 86);
	sctx.lineTo(130, 118);
	sctx.closePath();
	sctx.fill();
	sctx.strokeStyle = '#2a536a';
	sctx.lineWidth = 2.5;
	wave(sctx, 20, 128, 110, 2.5, 5);
	wave(sctx, 20, 138, 110, 2.5, 5);

	sctx.fillStyle = INK;
	sctx.textAlign = 'center';
	sctx.font = `600 11px ${SANS}`;
	sctx.fillText('BODENSEE', width / 2, 30);
	sctx.font = `italic 30px ${SERIF}`;
	sctx.fillText('85', 52, 172);
	sctx.font = `600 14px ${SANS}`;
	sctx.fillText('€', 94, 172);

	// Punch the perforation: half circles along every edge make the stamp look torn.
	sctx.globalCompositeOperation = 'destination-out';
	sctx.beginPath();
	for (let x = 7; x < width; x += 14) {
		sctx.moveTo(x + 5, 0);
		sctx.arc(x, 0, 5, 0, Math.PI * 2);
		sctx.moveTo(x + 5, height);
		sctx.arc(x, height, 5, 0, Math.PI * 2);
	}
	for (let y = 7; y < height; y += 14) {
		sctx.moveTo(5, y);
		sctx.arc(0, y, 5, 0, Math.PI * 2);
		sctx.moveTo(width + 5, y);
		sctx.arc(width, y, 5, 0, Math.PI * 2);
	}
	sctx.fill();
	sctx.globalCompositeOperation = 'source-over';

	ctx.save();
	ctx.translate(918, 128);
	ctx.rotate(-0.09);
	ctx.drawImage(stamp, -width / 2, -height / 2);
	ctx.restore();
}

/** One line of text bent around a circle. Angle 0 is the top, clockwise. */
function arcText(
	ctx: CanvasRenderingContext2D,
	text: string,
	radius: number,
	startAngle: number,
	step: number,
	flipped: boolean
) {
	ctx.textAlign = 'center';
	[...text].forEach((char, index) => {
		const angle = startAngle + index * step;
		ctx.save();
		ctx.translate(Math.sin(angle) * radius, -Math.cos(angle) * radius);
		ctx.rotate(flipped ? angle + Math.PI : angle);
		ctx.fillText(char, 0, 0);
		ctx.restore();
	});
}

/** The round postmark with wavy cancellation lines, stamped over the photo corner. */
function paintPostmark(ctx: CanvasRenderingContext2D, locale: Locale) {
	const cx = 786;
	const cy = 180;

	ctx.save();
	ctx.translate(cx, cy);
	ctx.rotate(-0.12);
	ctx.strokeStyle = POSTMARK_INK;
	ctx.fillStyle = POSTMARK_INK;

	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.arc(0, 0, 62, 0, Math.PI * 2);
	ctx.stroke();
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.arc(0, 0, 51, 0, Math.PI * 2);
	ctx.stroke();

	ctx.font = `600 12px ${SANS}`;
	arcText(ctx, 'BODENSEE', 56, -0.5, 0.125, false);
	arcText(ctx, 'GUIDE', 56, Math.PI + 0.22, -0.13, true);

	const date = new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
		day: '2-digit',
		month: '2-digit',
		year: '2-digit'
	}).format(new Date());
	ctx.textAlign = 'center';
	ctx.font = `500 14px ${SANS}`;
	ctx.fillText(date, 0, 5);
	ctx.restore();

	// Cancellation lines running left from the postmark.
	ctx.strokeStyle = POSTMARK_INK;
	ctx.lineWidth = 1.5;
	for (let line = 0; line < 4; line++) {
		ctx.beginPath();
		const baseY = cy - 24 + line * 14;
		for (let x = 0; x <= 150; x += 5) {
			const y = baseY + Math.sin(x / 13 + line * 0.6) * 3;
			if (x === 0) ctx.moveTo(cx - 215 + x, y);
			else ctx.lineTo(cx - 215 + x, y);
		}
		ctx.stroke();
	}
}

export async function renderPostcard(
	location: Location,
	locale: Locale,
	note: string
): Promise<HTMLCanvasElement> {
	const canvas = document.createElement('canvas');
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d');
	if (!ctx) return canvas;

	const url = location.image
		? mediumPhoto(location.image.url)
		: placeholderImage(location.categories);
	const image: HTMLImageElement | null = await loadImage(url).catch(() => null);

	paintPaper(ctx);
	paintPhoto(ctx, image);
	paintStamp(ctx);
	paintPostmark(ctx, locale);

	// Caption: the place in a quiet serif, the station and kind underneath.
	ctx.fillStyle = INK;
	ctx.textAlign = 'left';
	ctx.font = `60px ${SERIF}`;
	const titleLines = wrap(ctx, location.name[locale] ?? location.name.de, WIDTH - MARGIN * 2, 2);
	titleLines.forEach((line, index) => ctx.fillText(line, MARGIN, 844 + index * 66));
	const captionY = 844 + (titleLines.length - 1) * 66;

	ctx.fillStyle = SOFT_INK;
	ctx.font = `600 21px ${SANS}`;
	ctx.fillText(
		`${location.nearestStation} · ${categoryLabel(location.categories[0] ?? 'nature')}`.toUpperCase(),
		MARGIN + 2,
		captionY + 42
	);

	// A thin rule with a small wave in the middle separates picture and message.
	const dividerY = captionY + 84;
	ctx.strokeStyle = RULE;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(MARGIN, dividerY);
	ctx.lineTo(WIDTH / 2 - 28, dividerY);
	ctx.moveTo(WIDTH / 2 + 28, dividerY);
	ctx.lineTo(WIDTH - MARGIN, dividerY);
	ctx.stroke();
	ctx.strokeStyle = 'rgba(14, 42, 61, 0.45)';
	wave(ctx, WIDTH / 2 - 22, dividerY, 44, 4, 1);

	// Ruled message lines, with the note written on them.
	const noteLines = note.trim()
		? ((ctx.font = `italic 33px ${SERIF}`), wrap(ctx, note.trim(), WIDTH - MARGIN * 2, 3))
		: [];
	for (let line = 0; line < 4; line++) {
		const y = dividerY + 62 + line * 44;
		ctx.strokeStyle = RULE;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(MARGIN, y);
		ctx.lineTo(WIDTH - MARGIN, y);
		ctx.stroke();
		if (noteLines[line]) {
			ctx.fillStyle = NOTE_INK;
			ctx.font = `italic 33px ${SERIF}`;
			ctx.fillText(noteLines[line], MARGIN + 2, y - 11);
		}
	}

	// Footer: where it was made and who made it.
	const [latitude, longitude] = location.coordinates;
	const east = longitude < 0 ? 'W' : locale === 'de' ? 'O' : 'E';
	ctx.fillStyle = SOFT_INK;
	ctx.font = `19px ${SANS}`;
	ctx.textAlign = 'left';
	ctx.fillText(
		`${latitude.toFixed(4)}° N · ${Math.abs(longitude).toFixed(4)}° ${east}`,
		MARGIN,
		HEIGHT - 58
	);
	ctx.textAlign = 'right';
	ctx.font = `italic 22px ${SERIF}`;
	ctx.fillStyle = 'rgba(14, 42, 61, 0.72)';
	ctx.fillText('Bodensee Guide', WIDTH - MARGIN, HEIGHT - 58);
	ctx.textAlign = 'left';

	return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
	return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

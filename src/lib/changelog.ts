import type { LocalizedText } from './data/types';

/** One day of reader-facing changes. Dates are the keys and anchors, one entry per day. */
export interface ChangelogEntry {
	/** ISO day, e.g. 2026-12-12. */
	date: string;
	kind: 'feature' | 'fix' | 'polish';
	title: LocalizedText;
	changes: LocalizedText[];
}

const text = (de: string, en: string): LocalizedText => ({ de, en });

/** Newest first. Add to an existing day instead of creating a second entry for the same date. */
export const changelog: ChangelogEntry[] = [
	{
		date: '2026-12-22',
		kind: 'polish',
		title: text('Eine Sprache, eine Adresse', 'One language, one address'),
		changes: [
			text(
				'Die Sprache steckt nicht mehr in der Adresse: Der Guide erscheint auf Deutsch oder Englisch – je nach Gerätesprache oder deiner Wahl in den Einstellungen – und bleibt unter derselben Adresse erreichbar.',
				'The language no longer lives in the address: the guide opens in German or English – following your device language or your choice in Settings – and stays reachable at the same address.'
			)
		]
	},
	{
		date: '2026-12-20',
		kind: 'feature',
		title: text('Neu und aufgeräumt', 'New and tidy'),
		changes: [
			text(
				'Die Neuigkeiten-Seite lässt sich durchsuchen, nach Art filtern und nach Monaten lesen; lange Einträge klappen auf Wunsch ganz auf.',
				'The news page can be searched, filtered by kind and read month by month; long entries expand when you want all of it.'
			),
			text(
				'Die Neuigkeiten filtern jetzt über kompakte Chips nach Art statt über einen großen Kalender.',
				'News now filters by kind through compact chips instead of a big calendar.'
			),
			text(
				'Die Einstellungen sind klarer gegliedert – Anzeige, Entdecken und App-Infos –, mit Fortschrittsbalken im Entdecker-Pass und aufklappbaren Quellenangaben.',
				'Settings are grouped more clearly – appearance, explore and app info – with a progress bar in the explorer passport and collapsible credits.'
			),
			text(
				'Unter Datenschutz steht jetzt, worum es dort geht; „App installieren“ verschwindet, wenn die App schon installiert ist.',
				'The privacy row now says what it is about, and “Install app” disappears once the app is installed.'
			),
			text(
				'Postkarten sehen jetzt wie echte Postkarten aus – Foto im Passepartout, Briefmarke mit Stempel und deine Nachricht in Schreibschrift auf Linien – und liegen immer über der Ortsansicht.',
				'Postcards now look like real ones – the photo in a matte, a stamp with a postmark and your message in a handwritten style on ruled lines – and always open above the place view.'
			)
		]
	},
	{
		date: '2026-12-13',
		kind: 'fix',
		title: text('Rundere Bedienung', 'Smoother controls'),
		changes: [
			text(
				'Behoben: Die Karte blieb nach dem Laden hängen und Knöpfe reagierten nicht - ein Fehler in der Statistik-Anbindung hatte die Seite eingefroren.',
				'Fixed: the map stayed stuck after loading and buttons did not respond - a bug in the analytics binding had frozen the page.'
			),
			text(
				'Alle Symbole sind wieder da: Reisepass, Sammlungen, Zurück, Mikrofon, Nähe, Kartenebenen und die Augen der Merkliste.',
				'Every icon is back: passport, collections, back, microphone, nearby, map layers and the wishlist eyes.'
			),
			text(
				'Eine Postkarte öffnet jetzt über der Ortsansicht statt dahinter.',
				'A postcard now opens above the place view instead of behind it.'
			),
			text(
				'Escape schließt nur das oberste Blatt, und die Tastatur landet direkt im geöffneten Blatt.',
				'Escape closes only the topmost sheet, and the keyboard lands directly in the opened sheet.'
			),
			text(
				'Ein Merklisten-Eintrag öffnet den Ort auch dann, wenn die Karte schon sichtbar ist.',
				'A wishlist entry opens the place even when the map is already visible.'
			),
			text(
				'Die Rückmeldung nach dem Teilen stimmt: kopiert, geteilt oder fehlgeschlagen.',
				'The feedback after sharing is right: copied, shared or failed.'
			),
			text(
				'Die Kartenquellen stehen wieder klein auf der Karte selbst.',
				'The map sources are named on the map itself again, small but visible.'
			),
			text(
				'Der Sprachwechsel lädt die Seite neu, damit sofort alles in der neuen Sprache steht.',
				'Switching the language reloads the page, so everything is in the new language right away.'
			),
			text(
				'Die Bildergalerie zeigt 1600-Pixel-Vorschaubilder statt der schweren Originale - rund ein Zehntel der Daten.',
				'The photo gallery shows 1600 px previews instead of the heavy originals - about a tenth of the data.'
			),
			text(
				'Nebenseiten laden schneller: die Blätter für Merkliste, Einstellungen und Reisepass kommen erst beim Öffnen dazu.',
				'Secondary pages load faster: the wishlist, settings and passport sheets are only fetched when opened.'
			),
			text(
				'Mit großer Schrift bleibt alles lesbar - auch auf kleinen Handys: lange Ortsnamen umbrechen jetzt, statt abgeschnitten zu werden.',
				'Everything stays readable with large text, even on small phones: long place names now wrap instead of being cut off.'
			),
			text(
				'Kleine Knöpfe - Stopps sortieren, Listen- und Merklisten-Aktionen - sind leichter zu treffen.',
				'Small buttons - reordering stops, list and wishlist actions - are easier to hit.'
			),
			text(
				'Ein Name für die Merkliste an allen Stellen, und der Filter-Knopf zeigt, wie viele Orte er übrig lässt.',
				'One name for the wishlist everywhere, and the filter button now says how many places it leaves.'
			),
			text(
				'Kartenpunkte lassen sich leichter antippen, und der Kartenknopf zeigt, welche Ansicht gerade aktiv ist.',
				'Map pins are easier to tap, and the map button shows which layer is active.'
			),
			text(
				'Teilen-Knöpfe tragen jetzt ein Teilen-Symbol statt eines Pfeils.',
				'Share buttons now use a share icon instead of an arrow.'
			),
			text(
				'Bilder erscheinen nicht mehr aus dem Nichts: Während sie laden, pulsiert das Symbol des Orts im Rahmen, danach blendet das Foto ein - in Listen, auf der Empfehlungskarte, oben im Ort und in der großen Bildansicht.',
				'Photos no longer pop in from nothing: while they load, the place icon pulses in the frame, then the picture fades in - in lists, on the reveal card, at the top of a place and in the photo view.'
			),
			text(
				'Escape schließt bei offener Bildansicht nur diese - der Ort bleibt dahinter stehen.',
				'Escape closes only the photo view when it is open - the place stays behind it.'
			),
			text(
				'Auch die englischen Seiten sind jetzt echte statische Seiten: /en und seine Unterseiten liefern kein 404 mehr und öffnen sofort.',
				'The English pages are now real static pages too: /en and its subpages no longer 404 and open instantly.'
			),
			text(
				'Die installierte App öffnet jetzt auch offline: Seiten und Dateien liegen im Cache und starten ohne Verbindung.',
				'The installed app now opens offline too: pages and files are cached and start without a connection.'
			),
			text(
				'Merkliste, Einstellungen und Reisepass werden im Hintergrund geladen, während die Karte still ist - der erste Tipp öffnet sofort.',
				'Wishlist, settings and passport are fetched in the background while the map is idle - the first tap opens immediately.'
			),
			text(
				'Die Datenschutz-Seite liegt jetzt unter /privacy - die Adresse ist englisch wie der Rest der App.',
				'The privacy page now lives at /privacy - the URL is English like the rest of the app.'
			),
			text(
				'Jeder Ort hat jetzt ein Bild: das eigene Foto, wo es eines gibt, sonst ein Blick auf die Stadt oder Landschaft drumherum. Die Bildnachweise stehen in der großen Ansicht.',
				'Every place now has an image: its own photo where one exists, otherwise a view of the town or landscape around it. The photo credits are shown in the full view.'
			)
		]
	},
	{
		date: '2026-12-12',
		kind: 'feature',
		title: text('Mehr Platz am Schreibtisch', 'More room at the desk'),
		changes: [
			text(
				'Eine feste Leiste links auf großen Bildschirmen: Navigation, Merkliste und Einstellungen ohne Kopfzeile.',
				'An anchored rail on large screens: navigation, wishlist and settings without a header row.'
			),
			text(
				'Diese Neuigkeiten-Seite mit Kalender und Filtern nach Tag.',
				'This news page with a calendar and filtering by day.'
			),
			text(
				'Einheitlichere Bedienelemente aus daisyUI und Tailwind statt eigenem CSS.',
				'More consistent controls from daisyUI and Tailwind instead of custom CSS.'
			),
			text(
				'Viele neue Tests und Attrappen für Daten, Speicher und Kartenfunktionen.',
				'Many new tests and mocks for data, storage and map helpers.'
			),
			text(
				'Alle Abhängigkeiten auf dem neuesten Stand, TypeScript bleibt bei 6.0.3; Formatieren und Prüfen laufen jetzt über Bun.',
				'All dependencies up to date, TypeScript stays at 6.0.3; formatting and linting now run through Bun.'
			)
		]
	},
	{
		date: '2026-11-28',
		kind: 'feature',
		title: text('Planen, teilen, sammeln', 'Plan, share, collect'),
		changes: [
			text(
				'Die Tour-Planung macht aus einer Route einen teilbaren Tagesplan.',
				'The tour planner turns a route into a shareable day plan.'
			),
			text(
				'Ein Ortstipp lässt sich als Nachricht entwerfen und weitergeben.',
				'A place tip can be drafted and passed on as a message.'
			),
			text(
				'Regen- und Saison-Mini-Guides passen die Auswahl an Tag und Wetter an.',
				'Rainy-day and seasonal mini guides adapt the selection to the day and weather.'
			),
			text(
				'Eine Postkarte als Bild, ein kleines Reisepass-Stempelheft und handverlesene Sammlungen.',
				'A postcard as a picture, a little passport of stamps and hand-picked collections.'
			),
			text(
				'Die Karte zeigt die Tourlinie, besuchte Orte und nahe Ziele; die Empfehlung bekommt eine kleine Enthüllung.',
				'The map shows the tour line, visited places and nearby picks; the recommendation gets a small reveal.'
			),
			text('Optional: Suche per Spracheingabe.', 'Optional: search by voice.')
		]
	},
	{
		date: '2026-11-24',
		kind: 'polish',
		title: text('Schnelle Karte, kleine Bilder', 'A fast map, small pictures'),
		changes: [
			text(
				'Die Karte füllt den ganzen Bildschirm und schwenkt flüssiger.',
				'The map fills the whole screen and pans more smoothly.'
			),
			text(
				'Listen laden kleine Vorschaubilder, die Detailseite ein mittleres Foto.',
				'Lists load small thumbnails, the detail view a medium-sized photo.'
			)
		]
	},
	{
		date: '2026-11-17',
		kind: 'polish',
		title: text('Ein ruhiger Rahmen', 'A calm frame'),
		changes: [
			text(
				'Ein gemeinsames Design-System für Blätter, Karten und Bedienelemente.',
				'A shared design system for sheets, cards and controls.'
			),
			text(
				'Datenschutz- und Fehlerseite im selben ruhigen Rahmen wie die App.',
				'Privacy and error pages in the same calm frame as the app.'
			)
		]
	},
	{
		date: '2026-11-14',
		kind: 'feature',
		title: text('Erster Ausflug', 'First outing'),
		changes: [
			text(
				'Empfehlungen rund um den Bodensee mit Suche, Filtern und Karte.',
				'Recommendations around Lake Constance with search, filters and a map.'
			),
			text('Zwei Sprachen, Deutsch und Englisch.', 'Two languages, German and English.')
		]
	}
];

export const latestDate = changelog[0]?.date ?? '';

/** Number of individual changes across the entries, for the summary line. */
export function countChanges(entries: ChangelogEntry[] = changelog): number {
	return entries.reduce((sum, entry) => sum + entry.changes.length, 0);
}

/** Entries per kind, for the filter pills. */
export function countByKind(
	entries: ChangelogEntry[] = changelog
): Record<ChangelogEntry['kind'], number> {
	const counts: Record<ChangelogEntry['kind'], number> = { feature: 0, fix: 0, polish: 0 };
	for (const entry of entries) counts[entry.kind] += 1;
	return counts;
}

/** One month of entries, newest first like the source list. */
export interface ChangelogMonth {
	/** ISO year-month, e.g. 2026-12, also usable as an anchor id. */
	key: string;
	entries: ChangelogEntry[];
}

/** Splits the newest-first list into months so the page can print month headings. */
export function groupByMonth(entries: ChangelogEntry[] = changelog): ChangelogMonth[] {
	const months: ChangelogMonth[] = [];
	for (const entry of entries) {
		const key = entry.date.slice(0, 7);
		const current = months[months.length - 1];
		if (current?.key === key) current.entries.push(entry);
		else months.push({ key, entries: [entry] });
	}
	return months;
}

/** Lowercases and strips accents so "kase" still finds "Käse". */
function fold(value: string): string {
	return value
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/ß/g, 'ss');
}

/**
 * Entries whose title or changes contain the query, ignoring case and accents. Both
 * languages are searched: a reader may remember a word from the other one.
 */
export function searchEntries(
	query: string,
	entries: ChangelogEntry[] = changelog
): ChangelogEntry[] {
	const needle = fold(query.trim());
	if (!needle) return entries;
	return entries.filter((entry) =>
		[entry.title, ...entry.changes].some(
			(text) => fold(text.de).includes(needle) || fold(text.en).includes(needle)
		)
	);
}

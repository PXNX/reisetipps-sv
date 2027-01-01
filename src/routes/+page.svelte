<script lang="ts">
	import { page } from '$app/state';
	import { browser } from '$app/env';
	import * as m from '#lib/paraglide/messages.js';
	import { locations } from '#lib/data/locations';
	import { directionsUrl, type Location } from '#lib/data/types';
	import { categoryLabel } from '#lib/categories';
	import { locationIconName } from '#lib/icons';
	import LoadingImage from '#lib/components/ui/LoadingImage.svelte';
	import { currentLocale, localize } from '#lib/i18n';
	import { findMatches } from '#lib/recommend';
	import { matchesQuery } from '#lib/search';
	import { openingStatus } from '#lib/openingHours';
	import { haversineDistanceKm } from '#lib/geo';
	import { parseShareState, shareOrCopy, sharePath } from '#lib/share';
	import { tour } from '#lib/stores/tour.svelte';
	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { filters } from '#lib/stores/filters.svelte';
	import { focusRequest } from '#lib/stores/focusRequest.svelte';
	import { trackEvent } from '#lib/telemetry';
	import { thumbnail } from '#lib/photos';
	import BottomSheet from '#lib/components/sheets/BottomSheet.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import RevealCard from '#lib/components/places/RevealCard.svelte';
	import CollectionsSheet from '#lib/components/sheets/CollectionsSheet.svelte';
	import PostcardSheet from '#lib/components/sheets/PostcardSheet.svelte';
	import { getCollection } from '#lib/collections';
	import FilterSheet from '#lib/components/sheets/FilterSheet.svelte';
	import LocationDetails from '#lib/components/places/LocationDetails.svelte';
	import type { MapLayer } from '#lib/mapTiles';

	let selected = $state<Location | null>(null);
	let layer = $state<MapLayer>('standard');
	let layersOpen = $state(false);
	let layerMenu = $state<HTMLElement | null>(null);

	const layerOptions: { id: MapLayer; icon: string; label: () => string }[] = [
		{ id: 'standard', icon: 'map', label: m.layer_standard },
		{ id: 'topo', icon: 'terrain', label: m.layer_topo },
		{ id: 'transit', icon: 'transit', label: m.layer_transit }
	];
	const currentLayer = $derived(layerOptions.find((option) => option.id === layer)!);
	let focusId = $state<string | null>(null);
	let query = $state('');
	// The field itself stays immediate; filtering, the dropdown and the map trail it a little so a
	// fast typist doesn't re-run the whole search (and marker diffing) on every character.
	let appliedQuery = $state('');
	$effect(() => {
		const value = query;
		if (!value) {
			appliedQuery = value;
			return;
		}
		const timer = setTimeout(() => (appliedQuery = value), 140);
		return () => clearTimeout(timer);
	});
	let hideVisited = $state(false);
	let origin = $state<[number, number] | null>(null);
	let mapCenter = $state<[number, number]>([47.66, 9.35]);
	let locating = $state(false);
	let locationError = $state(false);
	let filterOpen = $state(false);
	let listOpen = $state(false);
	let collectionOpen = $state(false);
	let postcardOpen = $state(false);
	let activeCollectionId = $state<string | null>(null);
	const activeCollection = $derived(getCollection(activeCollectionId));
	let notice = $state<'fallback' | 'no-matches' | null>(null);
	let reveal = $state<Location | null>(null);
	let revealTimer: ReturnType<typeof setTimeout> | null = null;
	const reduceMotion = browser && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let shown = $state<string[]>([]);
	let resultDistance = $state<number | null>(null);
	let resultSource = $state<'gps' | 'map' | null>(null);
	let shareResult = $state<'shared' | 'copied' | 'failed' | null>(null);

	// The Web Speech API is not in the TypeScript DOM types yet, so describe just the part we use.
	interface SpeechRecognitionLike {
		lang: string;
		interimResults: boolean;
		maxAlternatives: number;
		onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
		onerror: (() => void) | null;
		onend: (() => void) | null;
		start(): void;
		stop(): void;
	}
	type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
	let recognition: SpeechRecognitionLike | null = null;
	let voiceSupported = $state(false);
	let listening = $state(false);
	let voiceError = $state(false);

	function speechConstructor(): SpeechRecognitionCtor | undefined {
		if (!browser) return undefined;
		const scope = window as unknown as {
			SpeechRecognition?: SpeechRecognitionCtor;
			webkitSpeechRecognition?: SpeechRecognitionCtor;
		};
		return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
	}

	function toggleVoice() {
		if (listening) {
			recognition?.stop();
			listening = false;
			return;
		}
		const Constructor = speechConstructor();
		if (!Constructor) return;
		recognition = new Constructor();
		recognition.lang = currentLocale() === 'de' ? 'de-DE' : 'en-GB';
		recognition.interimResults = false;
		recognition.maxAlternatives = 1;
		recognition.onresult = (event) => {
			const transcript = event.results[0]?.[0]?.transcript?.trim();
			if (transcript) {
				query = transcript;
				trackEvent('voice_search_used', {});
			}
		};
		recognition.onerror = () => {
			voiceError = true;
			setTimeout(() => (voiceError = false), 6000);
		};
		recognition.onend = () => {
			listening = false;
			recognition = null;
		};
		try {
			recognition.start();
			listening = true;
			voiceError = false;
			trackEvent('voice_search_started', {});
		} catch {
			voiceError = true;
		}
	}

	$effect(() => {
		voiceSupported = Boolean(speechConstructor());
		return () => {
			recognition?.stop();
			if (revealTimer) clearTimeout(revealTimer);
		};
	});

	// A shared link restores its filters, tour and open place once. After that the reader's own
	// choices win, so navigating inside the app never overwrites them again.
	let restoredFromLink = false;
	$effect(() => {
		if (restoredFromLink || !browser) return;
		restoredFromLink = true;
		const state = parseShareState(page.url.searchParams);
		if (state.categories?.length) filters.categories = state.categories;
		if (state.duration) filters.duration = state.duration;
		if (state.query) query = state.query;
		if (state.tour) tour.setStops(state.tour);
		if (state.mode) tour.setMode(state.mode);
		const id = state.focus;
		if (id) {
			selected = locations.find((location) => location.id === id) ?? null;
			focusId = id;
		}
	});

	// A wishlist entry (or another sheet) can ask the already-mounted map to open a place:
	// a URL change alone would not re-run the one-shot restore above.
	$effect(() => {
		const token = focusRequest.token;
		const id = focusRequest.id;
		if (token === 0 || !id) return;
		const location = locations.find((entry) => entry.id === id);
		if (!location) return;
		selected = location;
		focusId = id;
	});

	/** The reveal hands over to the details sheet; a tap can skip the short animation. */
	function openPick(pick: Location) {
		if (revealTimer) clearTimeout(revealTimer);
		revealTimer = null;
		reveal = null;
		selected = pick;
		focusId = pick.id;
	}

	function skipReveal() {
		if (reveal) openPick(reveal);
	}

	/** A collection opens as a short list, so the choice feels small and doable. */
	function selectCollection(id: string) {
		activeCollectionId = id;
		collectionOpen = false;
		listOpen = true;
		// A hand-picked set should show its places, not the leftovers of an earlier filter.
		filters.reset();
	}

	function leaveCollection() {
		activeCollectionId = null;
		trackEvent('collection_left', {});
	}

	/** One clear way out of an empty result: show everything again. */
	function showAll() {
		filters.reset();
		hideVisited = false;
		activeCollectionId = null;
		query = '';
		notice = null;
		trackEvent('empty_state_reset', {});
	}

	/** Copies a link that opens this exact view, including the current filters and search. */
	async function shareView() {
		const path = sharePath({
			categories: filters.categories,
			duration: filters.duration,
			query
		});
		const url = new URL(path, page.url.origin).href;
		const result = await shareOrCopy(url, m.app_name(), m.share_hint());
		shareResult = result;
		trackEvent('view_shared', { result, places: shownLocations.length });
		setTimeout(() => (shareResult = null), 2600);
	}

	/** Places on the map: filters, search and visited state applied, nearest first when located. */
	const shownLocations = $derived.by(() => {
		const cats = filters.categories;
		const dur = filters.duration;
		const locale = currentLocale();
		const list = locations.filter((location) => {
			if (activeCollection && !activeCollection.placeIds.includes(location.id)) return false;
			if (hideVisited && locationMarks.isVisited(location.id)) return false;
			if (cats.length > 0 && !location.categories.some((c) => cats.includes(c))) return false;
			if (dur && !location.duration.includes(dur)) return false;
			return matchesQuery(location, appliedQuery, locale);
		});
		const from = origin;
		if (!from) return list;
		return [...list].sort(
			(a, b) => haversineDistanceKm(from, a.coordinates) - haversineDistanceKm(from, b.coordinates)
		);
	});

	const searchResults = $derived(appliedQuery.trim() ? shownLocations.slice(0, 25) : []);

	/**
	 * Opening state per place, computed once per mount instead of in every list row on every
	 * update. `locations` never changes, so this runs once; a fresh sheet recomputes it.
	 */
	const openStates = $derived(
		new Map(locations.map((location) => [location.id, openingStatus(location.openingHours)]))
	);

	/** Small badge on the filter button, so active filters are never a surprise. */
	const activeFilterCount = $derived(
		filters.categories.length + (filters.duration ? 1 : 0) + (origin ? 1 : 0)
	);

	// A quiet toast disappears on its own; the reader should never have to dismiss a hint.
	$effect(() => {
		if (!notice) return;
		const timer = setTimeout(() => (notice = null), 7000);
		return () => clearTimeout(timer);
	});

	function onselect(location: Location) {
		selected = location;
		focusId = location.id;
		resultSource = origin ? 'gps' : null;
		resultDistance = origin ? haversineDistanceKm(origin, location.coordinates) : null;
		query = '';
		trackEvent('map_place_opened', { place: location.id });
	}

	function close() {
		selected = null;
		// Cleared so the map flies to the same place again when it is reopened later.
		focusId = null;
	}

	function toggleHideVisited() {
		hideVisited = !hideVisited;
		trackEvent('map_hide_visited', { hidden: hideVisited });
	}

	function setLayer(next: MapLayer) {
		layer = next;
		layersOpen = false;
		trackEvent('map_layer_changed', { layer: next });
	}

	/** The layer menu closes on any tap outside it, e.g. when the reader starts panning. */
	function onWindowPointerDown(event: PointerEvent) {
		if (layersOpen && layerMenu && !layerMenu.contains(event.target as Node)) layersOpen = false;
	}

	function openList() {
		listOpen = true;
		trackEvent('map_list_opened', { places: shownLocations.length });
	}

	function onSearchKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			appliedQuery = query;
			if (searchResults.length > 0) onselect(searchResults[0]);
		} else if (event.key === 'Escape') {
			query = '';
		}
	}

	function useMyLocation() {
		if (!navigator.geolocation) {
			locationError = true;
			return;
		}
		locating = true;
		locationError = false;
		navigator.geolocation.getCurrentPosition(
			(position) => {
				origin = [position.coords.latitude, position.coords.longitude];
				locating = false;
				trackEvent('filter_location', { used: true });
			},
			() => {
				locating = false;
				locationError = true;
			},
			{ enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 }
		);
	}

	function clearLocation() {
		origin = null;
		locationError = false;
		trackEvent('filter_location', { used: false });
	}

	function getRoughLocation(): Promise<[number, number] | null> {
		return new Promise((resolve) => {
			if (!navigator.geolocation) return resolve(null);
			navigator.geolocation.getCurrentPosition(
				(position) => resolve([position.coords.latitude, position.coords.longitude]),
				() => resolve(null),
				{ enableHighAccuracy: false, timeout: 8_000, maximumAge: 5 * 60_000 }
			);
		});
	}

	/** Rank matching places by distance from the reader (or the map centre) and offer the closest. */
	async function recommendNearby() {
		locating = true;
		notice = null;
		let center: [number, number];
		let source: 'gps' | 'map';

		if (origin) {
			center = origin;
			source = 'gps';
		} else {
			const position = await getRoughLocation();
			if (position) {
				origin = position;
				center = position;
				source = 'gps';
				trackEvent('filter_location', { used: true });
			} else {
				center = mapCenter;
				source = 'map';
				notice = 'fallback';
			}
		}
		locating = false;

		const matches = findMatches({
			categories: filters.categories,
			duration: filters.duration,
			origin: center
		});
		const unseen = matches.filter((location) => !shown.includes(location.id));
		const pool = unseen.length > 0 ? unseen : matches;
		if (pool.length === 0) {
			notice = 'no-matches';
			return;
		}

		const closest = pool.slice(0, Math.min(3, pool.length));
		const pick = closest[Math.floor(Math.random() * closest.length)];
		shown = [...shown, pick.id];
		resultDistance = haversineDistanceKm(center, pick.coordinates);
		resultSource = source;
		query = '';
		if (reduceMotion) {
			openPick(pick);
		} else {
			reveal = pick;
			if (revealTimer) clearTimeout(revealTimer);
			revealTimer = setTimeout(() => openPick(pick), 1400);
		}
		trackEvent('nearby_recommendation', {
			place: pick.id,
			source,
			distance_km: Math.round(resultDistance ?? 0),
			categories: filters.categories.length,
			duration: filters.duration ?? 'any'
		});
	}
</script>

<svelte:head>
	<title>{m.app_name()}</title>
	<!-- The map's first tiles are the slowest part of the map: open the connection while the
	     app bundle is still loading. Only the default layer is preconnected; the others are
	     merely resolved, as they are chosen later and rarely. Kept on this page only so the
	     changelog and privacy pages never dial a tile server. -->
	<link rel="preconnect" href="https://tile.openstreetmap.org" crossorigin="anonymous" />
	<link rel="dns-prefetch" href="https://a.tile.opentopomap.org" />
	<link rel="dns-prefetch" href="https://tileserver.memomaps.de" />
</svelte:head>
<svelte:window onpointerdown={onWindowPointerDown} />

<div class="bg-base-200 relative h-dvh w-full overflow-hidden">
	<div class="absolute inset-0">
		{#await import('#lib/components/map/LeafletMap.svelte')}
			<div class="flex h-full items-center justify-center">
				<span class="loading loading-lg loading-spinner text-primary"></span>
			</div>
		{:then { default: LeafletMap }}
			<LeafletMap
				locations={shownLocations}
				{focusId}
				{origin}
				highlightId={selected?.id ?? null}
				{onselect}
				{layer}
				oncenterchange={(center) => (mapCenter = center)}
			/>
		{:catch}
			<!-- A failed chunk fetch must not leave the spinner up forever. -->
			<div class="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
				<Icon name="info" class="text-primary" size={28} />
				<p class="text-base-content/75 max-w-sm text-sm leading-relaxed">{m.map_load_failed()}</p>
				<button type="button" class="btn btn-primary btn-sm" onclick={() => location.reload()}>
					{m.map_load_retry()}
				</button>
			</div>
		{/await}
	</div>

	<!-- Search shares the top row with the wishlist and settings buttons from the layout, which
	     sit in the top-right corner (2 × 2.75rem plus gaps), so the map below stays uncovered. -->
	<div
		class="pointer-events-none absolute top-[max(0.5rem,env(safe-area-inset-top))] right-[7.25rem] left-3 z-[1000] sm:right-auto sm:left-4 sm:w-[26rem] lg:right-4"
	>
		<div
			class="bg-base-100/90 focus-within:border-primary/60 focus-within:ring-primary/20 pointer-events-auto flex h-11 items-center gap-1 rounded-full border border-white/10 pr-1 pl-3.5 shadow-xl transition-shadow duration-200 focus-within:ring-3"
		>
			<Icon name="search" class="text-base-content/55 shrink-0" />
			<input
				type="search"
				class="placeholder:text-base-content/45 h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-base outline-none focus:outline-none"
				bind:value={query}
				onkeydown={onSearchKeydown}
				placeholder={m.map_search_placeholder()}
				aria-label={m.map_search_placeholder()}
				autocomplete="off"
			/>
			{#if voiceSupported}
				<button
					type="button"
					class="btn btn-circle btn-ghost h-10 min-h-10 w-10 {listening
						? 'mic-pulse text-primary'
						: 'text-base-content/60'}"
					onclick={toggleVoice}
					aria-label={listening ? m.voice_listening() : m.voice_search()}
					title={listening ? m.voice_listening() : m.voice_search()}
					aria-pressed={listening}
				>
					<Icon name="mic" size={18} />
				</button>
			{/if}
			{#if query}
				<button
					type="button"
					class="btn btn-circle btn-ghost h-10 min-h-10 w-10"
					onclick={() => (query = '')}
					aria-label={m.map_clear_search()}
					title={m.map_clear_search()}
				>
					<Icon name="close" size={18} />
				</button>
			{/if}
		</div>

		{#if voiceError}
			<p
				class="bg-base-100/90 text-error pointer-events-auto mt-2 rounded-xl border border-white/10 px-3 py-2 text-sm shadow-xl"
				role="alert"
			>
				{m.voice_error()}
			</p>
		{/if}

		{#if appliedQuery.trim()}
			<div
				class="bg-base-100/90 pointer-events-auto mt-2 overflow-hidden rounded-[1.15rem] border border-white/10 p-1.5 shadow-xl"
				role="listbox"
				aria-label={m.map_search_placeholder()}
			>
				<p class="text-base-content/55 px-2.5 py-1.5 text-xs font-semibold tracking-wide uppercase">
					{m.map_count({ count: shownLocations.length })}
				</p>
				<div class="scroll-slim max-h-[48dvh] overflow-y-auto">
					{#if searchResults.length === 0}
						<EmptyState
							compact
							icon="search"
							title={m.map_no_results()}
							body={m.empty_search_body()}
							actionLabel={m.empty_action_all()}
							onaction={showAll}
						/>
					{:else}
						{#each searchResults as location, index (location.id)}
							<div
								class="rise-in flex items-center gap-1 rounded-xl px-2 py-2 transition-colors hover:bg-white/6"
								style="animation-delay: {Math.min(index, 8) * 22}ms"
								role="option"
								aria-selected="false"
							>
								<button
									type="button"
									class="flex min-w-0 flex-1 items-center gap-3 text-left"
									onclick={() => onselect(location)}
								>
									<LoadingImage
										src={thumbnail(location)}
										icon={locationIconName(location)}
										iconSize={20}
										class="h-11 w-11 rounded-lg ring-1 ring-white/10"
									/>
									<span class="min-w-0 flex-1">
										<span class="line-clamp-2 block leading-tight font-semibold">
											{localize(location.name)}
										</span>
										<span class="text-base-content/65 block truncate text-sm">
											{location.nearestStation} · {categoryLabel(
												location.categories[0] ?? 'nature'
											)}
										</span>
									</span>
								</button>
								<a
									href={directionsUrl(location, origin)}
									target="_blank"
									rel="noreferrer"
									class="btn btn-circle btn-sm bg-primary/15 text-primary h-10 min-h-10 w-10 shrink-0 border-0"
									aria-label={m.bring_me_there()}
									title={m.bring_me_there()}
									onclick={() =>
										trackEvent('place_link_opened', { kind: 'directions', place: location.id })}
								>
									<Icon name="navigation" size={18} />
								</a>
							</div>
						{/each}
					{/if}
				</div>
			</div>
		{/if}
	</div>

	<!-- Top-right cluster: the ideas shortcut and the layer switcher. Phones put it on the
	     second row under the search; wide screens have room for it in the top row. -->
	<div
		class="absolute top-[calc(max(0.5rem,env(safe-area-inset-top))+3.25rem)] right-3 z-[1000] flex items-center gap-2 lg:top-[max(0.5rem,env(safe-area-inset-top))] lg:right-4"
	>
		<button
			type="button"
			class="btn h-11 min-h-11 gap-1 rounded-full border border-white/8 px-3 text-xs shadow-xl {activeCollection
				? 'btn-primary'
				: 'bg-base-100/90 text-base-content/85'}"
			aria-pressed={activeCollection !== null}
			onclick={() => {
				collectionOpen = true;
				trackEvent('collections_sheet_opened', {});
			}}
		>
			<Icon name="sparkle" size={16} />
			{m.collections_open()}
		</button>

		{#if !query.trim()}
			<details bind:this={layerMenu} bind:open={layersOpen} class="dropdown dropdown-end lg:hidden">
				<summary
					class="btn bg-base-100/90 text-base-content/85 h-11 gap-1 rounded-full border border-white/8 px-2.5 text-xs shadow-xl"
					aria-label="{m.map_layers()}: {currentLayer.label()}"
					title={m.map_layers()}
				>
					<Icon name={currentLayer.icon} size={16} />
					{currentLayer.label()}
				</summary>
				<div
					class="dropdown-content bg-base-100/90 mt-2 flex origin-top-right flex-col gap-0.5 rounded-2xl border border-white/10 p-1.5 shadow-xl"
					role="group"
					aria-label={m.map_layers()}
				>
					{#each layerOptions as option (option.id)}
						<button
							type="button"
							class="btn btn-sm justify-start rounded-xl {layer === option.id
								? 'btn-primary'
								: 'btn-ghost'}"
							aria-pressed={layer === option.id}
							onclick={() => setLayer(option.id)}
						>
							<Icon name={option.icon} />
							{option.label()}
						</button>
					{/each}
				</div>
			</details>
			<!-- The wrapper carries the breakpoint so the join can keep its own display. -->
			<div class="hidden lg:block">
				<div
					class="join bg-base-100/90 rounded-full border border-white/8 p-1 shadow-xl"
					role="group"
					aria-label={m.map_layers()}
				>
					{#each layerOptions as option (option.id)}
						<button
							type="button"
							class="btn join-item btn-sm {layer === option.id ? 'btn-primary' : 'btn-ghost'}"
							aria-pressed={layer === option.id}
							onclick={() => setLayer(option.id)}
						>
							<Icon name={option.icon} />
							{option.label()}
						</button>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<!-- Floating notices stack in one column so the collection banner, the notice and its
	     close button never overlap each other. -->
	<div
		class="pointer-events-none absolute inset-x-3 bottom-[5.75rem] z-[1000] flex flex-col gap-2 sm:right-auto sm:left-4 sm:w-full sm:max-w-sm"
	>
		{#if notice}
			<div
				class="rise-in bg-base-100/90 pointer-events-auto flex items-start gap-3 rounded-2xl border border-white/10 p-3.5 shadow-xl"
				role="status"
			>
				<Icon name="info" class="text-primary mt-0.5 shrink-0" />
				<div class="min-w-0 flex-1 space-y-2">
					<p class="text-sm leading-snug">
						{notice === 'fallback' ? m.nearby_fallback() : m.empty_body()}
					</p>
					{#if notice === 'no-matches'}
						<button class="btn btn-soft btn-sm" onclick={showAll}>{m.empty_action_all()}</button>
					{/if}
				</div>
				<button
					type="button"
					class="btn btn-circle btn-ghost btn-sm text-base-content/60 h-8 min-h-8 w-8 shrink-0"
					onclick={() => (notice = null)}
					aria-label={m.close()}
				>
					<Icon name="close" size={16} />
				</button>
			</div>
		{/if}

		{#if activeCollection}
			<div
				class="bg-base-100/90 pointer-events-auto mx-auto flex w-full max-w-sm items-center gap-2 rounded-xl border border-white/10 px-3 py-2 shadow-xl sm:mx-0"
			>
				<Icon name="sparkle" class="text-primary shrink-0" size={17} />
				<span class="min-w-0 flex-1 truncate text-sm font-semibold">
					{m.collections_active({ name: localize(activeCollection.title) })}
				</span>
				<button
					type="button"
					class="btn btn-circle btn-ghost btn-sm text-base-content/60 h-8 min-h-8 w-8 shrink-0"
					onclick={leaveCollection}
					aria-label={m.collections_clear()}
					title={m.collections_clear()}
				>
					<Icon name="close" size={16} />
				</button>
			</div>
		{/if}
	</div>

	<!-- Thumb bar. The side buttons keep their size; only the recommendation grows. It is
	     fixed to the viewport rather than the map box: on phones the dynamic viewport
	     height lags behind the browser toolbar, which could leave the bar offscreen. -->
	<div
		class="pointer-events-none fixed inset-x-0 bottom-0 z-[1000] px-3"
		style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom))"
	>
		<div class="pointer-events-auto mx-auto flex max-w-2xl items-center gap-2">
			<button
				type="button"
				class="btn bg-base-100/90 hover:bg-base-200 h-13 shrink-0 gap-2 rounded-full border border-white/10 px-3.5 font-semibold shadow-xl sm:px-4"
				onclick={openList}
				aria-label={m.map_view_list()}
				title={m.map_view_list()}
			>
				<Icon name="list" size={20} />
				<span class="hidden min-[400px]:inline">{m.map_view_list()}</span>
			</button>
			<button
				type="button"
				class="btn btn-primary min-w-0 flex-1 gap-1.5 border-0 px-3"
				style="height: 3.25rem"
				onclick={recommendNearby}
				disabled={locating}
			>
				{#if locating}
					<span class="loading loading-sm loading-spinner"></span>
				{:else}
					<Icon name="location-filled" size={18} />
				{/if}
				<span class="truncate">{locating ? m.locating() : m.nearby_short()}</span>
			</button>
			<button
				type="button"
				class="btn bg-base-100/90 hover:bg-base-200 relative h-13 shrink-0 gap-2 rounded-full border border-white/10 px-3.5 font-semibold shadow-xl sm:px-4"
				onclick={() => {
					filterOpen = true;
					trackEvent('filter_sheet_opened', {});
				}}
				aria-label={m.filter_title()}
				title={m.filter_title()}
			>
				<Icon name="filter" size={20} />
				<span class="hidden min-[400px]:inline">{m.filter_title()}</span>
				{#if activeFilterCount > 0}
					<span
						class="bg-secondary text-secondary-content absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold shadow"
					>
						{activeFilterCount}
					</span>
				{/if}
			</button>
		</div>
	</div>
</div>

<PostcardSheet open={postcardOpen} onclose={() => (postcardOpen = false)} location={selected} />

<CollectionsSheet
	open={collectionOpen}
	onclose={() => (collectionOpen = false)}
	onselect={selectCollection}
/>

<FilterSheet
	open={filterOpen}
	onclose={() => (filterOpen = false)}
	{origin}
	{locating}
	{locationError}
	onuseLocation={useMyLocation}
	onclearLocation={clearLocation}
	resultCount={shownLocations.length}
/>

<BottomSheet open={listOpen} onclose={() => (listOpen = false)} title={m.map_title()}>
	<div class="space-y-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<p class="text-base-content/70 text-sm">{m.map_count({ count: shownLocations.length })}</p>
			<div class="ml-auto flex items-center gap-2">
				<button
					type="button"
					class="btn btn-sm h-10 min-h-10 gap-2 {shareResult === 'copied' ||
					shareResult === 'shared'
						? 'btn-soft'
						: 'btn-ghost'}"
					onclick={shareView}
				>
					<Icon
						name={shareResult === 'copied' || shareResult === 'shared' ? 'check' : 'share'}
						size={18}
					/>
					<span aria-live="polite">
						{shareResult === 'copied'
							? m.share_copied()
							: shareResult === 'shared'
								? m.share_shared()
								: shareResult === 'failed'
									? m.share_failed()
									: m.share_view()}
					</span>
				</button>
				<button
					type="button"
					class="btn btn-sm h-10 min-h-10 gap-2 {hideVisited ? 'btn-soft' : 'btn-ghost'}"
					aria-pressed={hideVisited}
					onclick={toggleHideVisited}
				>
					<Icon name={hideVisited ? 'eye-off' : 'eye'} size={18} />
					{hideVisited ? m.map_show_visited() : m.map_hide_visited()}
				</button>
			</div>
		</div>

		{#if shownLocations.length === 0}
			<EmptyState
				title={m.empty_title()}
				body={m.empty_body()}
				actionLabel={m.empty_action_all()}
				onaction={showAll}
			/>
		{:else}
			<div class="space-y-2">
				{#each shownLocations as location, index (location.id)}
					{@const visited = locationMarks.isVisited(location.id)}
					{@const wishlisted = locationMarks.isWishlisted(location.id)}
					{@const openState = openStates.get(location.id) ?? 'unknown'}
					<div
						class="rise-in btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
						style="animation-delay: {Math.min(index, 8) * 22}ms"
					>
						<button
							type="button"
							class="flex min-w-0 flex-1 items-center gap-3 text-left"
							onclick={() => {
								listOpen = false;
								onselect(location);
							}}
						>
							<LoadingImage
								src={thumbnail(location)}
								icon={locationIconName(location)}
								iconSize={22}
								class="h-12 w-12 rounded-xl ring-1 ring-white/10"
							/>
							<span class="min-w-0 flex-1">
								<span class="flex items-center gap-1.5">
									<span class="line-clamp-2 leading-tight font-semibold">
										{localize(location.name)}
									</span>
									{#if wishlisted}<Icon
											name="star-filled"
											class="text-secondary shrink-0"
											size={14}
										/>{/if}
									{#if visited}<Icon
											name="check-circle"
											class="text-success shrink-0"
											size={14}
										/>{/if}
								</span>
								<span class="text-base-content/65 block truncate text-sm">
									{location.nearestStation}{origin
										? ` · ${Math.round(haversineDistanceKm(origin, location.coordinates))} km`
										: ''}{openState !== 'unknown'
										? ` · ${openState === 'open' ? m.open_short() : m.closed_short()}`
										: ''}
								</span>
							</span>
						</button>
						<a
							href={directionsUrl(location, origin)}
							target="_blank"
							rel="noreferrer"
							class="btn btn-circle btn-sm bg-primary/15 text-primary h-11 min-h-11 w-11 shrink-0 border-0"
							aria-label={m.bring_me_there()}
							title={m.bring_me_there()}
							onclick={() =>
								trackEvent('place_link_opened', { kind: 'directions', place: location.id })}
						>
							<Icon name="navigation" size={19} />
						</a>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</BottomSheet>

<BottomSheet
	open={selected !== null}
	onclose={close}
	title={selected ? localize(selected.name) : ''}
	subtitle={selected?.nearestStation}
>
	{#if selected}
		<div class="space-y-5">
			{#if resultSource}
				<div class="flex flex-wrap items-center gap-2">
					<span class="badge badge-soft badge-primary h-7 gap-1.5 px-2.5">
						<Icon name="sparkle" class="twinkle" size={15} />
						{resultSource === 'gps' ? m.nearby_from_gps() : m.nearby_from_map()}
					</span>
					{#if resultDistance !== null}
						<span class="badge badge-soft h-7 gap-1.5 px-2.5"
							>{m.nearby_distance({ km: resultDistance.toFixed(1) })}</span
						>
					{/if}
				</div>
			{/if}
			<LocationDetails
				location={selected}
				{origin}
				onpostcard={() => {
					postcardOpen = true;
					trackEvent('postcard_opened', { place: selected?.id ?? 'unknown' });
				}}
			/>
			<div class="grid gap-2 sm:grid-cols-2">
				<button class="btn btn-soft gap-2" onclick={recommendNearby} disabled={locating}>
					<Icon name="refresh" size={18} />
					{m.nearby_another()}
				</button>
				<button class="btn btn-ghost gap-2" onclick={close}>
					<Icon name="map" size={18} />
					{m.show_on_map()}
				</button>
			</div>
		</div>
	{/if}
</BottomSheet>

{#if reveal}
	<RevealCard location={reveal} distanceKm={resultDistance} oncontinue={skipReveal} />
{/if}

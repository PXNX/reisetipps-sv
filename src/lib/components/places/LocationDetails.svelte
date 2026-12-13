<script lang="ts">
	import {
		cyclingMapUrl,
		directionsUrl,
		googleMapsUrl,
		hikingMapUrl,
		transitUrl,
		type Location
	} from '#lib/data/types';
	import { localize } from '#lib/i18n';
	import { categoryLabel } from '#lib/categories';
	import { locationIconName, categoryIcons } from '#lib/icons';
	import Icon from '../ui/Icon.svelte';
	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { tour } from '#lib/stores/tour.svelte';
	import { placeholderImage } from '#lib/placeholderImage';
	import { largePhoto, mediumPhoto } from '#lib/photos';
	import { openingStatus } from '#lib/openingHours';
	import { trackEvent } from '#lib/telemetry';
	import ZoomableImage from './ZoomableImage.svelte';
	import * as m from '#lib/paraglide/messages.js';

	let {
		location,
		origin = null,
		onpostcard = () => {}
	}: {
		location: Location;
		origin?: [number, number] | null;
		onpostcard?: () => void;
	} = $props();

	const visited = $derived(locationMarks.isVisited(location.id));
	const wishlisted = $derived(locationMarks.isWishlisted(location.id));
	const inTour = $derived(tour.has(location.id));
	const openState = $derived(openingStatus(location.openingHours));

	function toggleVisited() {
		locationMarks.toggleVisited(location.id);
		trackEvent('visited_toggle', { action: visited ? 'remove' : 'add', place: location.id });
	}

	function toggleWishlist() {
		locationMarks.toggleWishlist(location.id);
		trackEvent('wishlist_toggle', { action: wishlisted ? 'remove' : 'add', place: location.id });
	}

	function toggleTour() {
		tour.toggle(location.id);
		trackEvent('tour_toggle', { action: inTour ? 'remove' : 'add', place: location.id });
	}

	function openLink(kind: 'directions' | 'transit' | 'maps' | 'hiking' | 'cycling' | 'website') {
		trackEvent('place_link_opened', { kind, place: location.id });
	}

	const imageSrc = $derived(
		location.image ? mediumPhoto(location.image.url) : placeholderImage(location.categories)
	);
	const imageAlt = $derived(
		location.image ? localize(location.image.alt) : localize(location.name)
	);
	/** Photos for the swipeable gallery, up to three. */
	const photos = $derived(
		(location.images ?? (location.image ? [location.image] : [])).map((photo) => ({
			src: largePhoto(photo.url),
			alt: localize(photo.alt),
			attribution: photo.attribution
		}))
	);
</script>

<div class="space-y-5">
	<figure class="rise-in">
		<ZoomableImage
			src={imageSrc}
			alt={imageAlt}
			attribution={location.image?.attribution}
			gallery={photos}
			icon={locationIconName(location)}
			class="h-52 sm:h-64"
		/>
	</figure>

	<div class="flex flex-wrap gap-1.5">
		{#each location.categories as category, i (category)}
			<span class="badge badge-soft h-7 gap-1.5 px-2.5">
				<Icon
					name={i === 0 && location.icon ? locationIconName(location) : categoryIcons[category]}
					size={17}
				/>
				{categoryLabel(category)}
			</span>
		{/each}
	</div>

	<div>
		<a
			href={directionsUrl(location, origin)}
			target="_blank"
			rel="noreferrer"
			class="btn btn-lg btn-primary w-full gap-2"
			onclick={() => openLink('directions')}
		>
			<Icon name="navigation" size={21} />
			{m.bring_me_there()}
		</a>
		<p class="text-base-content/60 mt-1.5 text-center text-xs">{m.directions_hint()}</p>
	</div>

	<p class="text-base-content/90 text-base leading-relaxed">{localize(location.description)}</p>

	<div class="tip">
		<div class="text-secondary flex items-center gap-2">
			<Icon name="bulb" size={18} />
			<span class="text-xs font-bold tracking-wide uppercase">{m.personal_tip()}</span>
		</div>
		<p class="mt-1.5 text-base leading-relaxed">{localize(location.tip)}</p>
	</div>

	<dl
		class="rounded-box bg-base-200/50 divide-y divide-white/8 overflow-hidden border border-white/8"
	>
		<div class="flex flex-wrap items-baseline justify-between gap-1 px-4 py-3">
			<dt class="text-base-content/65 text-sm">{m.nearest_station()}</dt>
			<dd class="text-base font-semibold">{location.nearestStation}</dd>
		</div>
		{#if location.openingHours}
			<div class="flex flex-wrap items-baseline justify-between gap-1 px-4 py-3">
				<dt class="text-base-content/65 text-sm">{m.opening_hours()}</dt>
				<dd class="flex flex-wrap items-center justify-end gap-2 text-base font-semibold">
					{#if openState !== 'unknown'}
						<span
							class="badge badge-soft h-7 gap-1.5 px-2.5 {openState === 'open'
								? 'badge-success'
								: ''}"
						>
							<span
								class="h-2 w-2 rounded-full {openState === 'open'
									? 'bg-success'
									: 'bg-base-content/40'}"
							></span>
							{openState === 'open' ? m.open_now() : m.closed_now()}
						</span>
					{/if}
					<span>{localize(location.openingHours)}</span>
				</dd>
			</div>
		{/if}
	</dl>

	<div class="space-y-2">
		<a
			href={transitUrl(location, origin)}
			target="_blank"
			rel="noreferrer"
			class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			onclick={() => openLink('transit')}
		>
			<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				><Icon name="transit" size={20} /></span
			>
			<span class="min-w-0 flex-1">
				<span class="block font-semibold">{m.transit_action()}</span>
				<span class="text-base-content/60 block text-sm">
					{origin ? m.transit_from_you() : m.transit_from({ station: location.nearestStation })}
				</span>
			</span>
			<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
		</a>
		<a
			href={googleMapsUrl(location)}
			target="_blank"
			rel="noreferrer"
			class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			onclick={() => openLink('maps')}
		>
			<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				><Icon name="map" size={20} /></span
			>
			<span class="min-w-0 flex-1">
				<span class="block font-semibold">{m.link_maps()}</span>
				<span class="text-base-content/60 block text-sm">{m.link_maps_desc()}</span>
			</span>
			<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
		</a>
		<a
			href={hikingMapUrl(location)}
			target="_blank"
			rel="noreferrer"
			class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			onclick={() => openLink('hiking')}
		>
			<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				><Icon name="walk" size={20} /></span
			>
			<span class="min-w-0 flex-1">
				<span class="block font-semibold">{m.link_hiking()}</span>
				<span class="text-base-content/60 block text-sm">{m.link_hiking_desc()}</span>
			</span>
			<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
		</a>
		<a
			href={cyclingMapUrl(location)}
			target="_blank"
			rel="noreferrer"
			class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			onclick={() => openLink('cycling')}
		>
			<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				><Icon name="bike" size={20} /></span
			>
			<span class="min-w-0 flex-1">
				<span class="block font-semibold">{m.link_cycling()}</span>
				<span class="text-base-content/60 block text-sm">{m.link_cycling_desc()}</span>
			</span>
			<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
		</a>

		{#if location.url}
			<a
				href={location.url}
				target="_blank"
				rel="noreferrer"
				class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
				onclick={() => openLink('website')}
			>
				<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
					><Icon name="globe" size={20} /></span
				>
				<span class="min-w-0 flex-1 font-semibold">{m.more_info()}</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</a>
		{/if}
	</div>

	<div class="space-y-3 border-t border-white/8 pt-5">
		<button
			type="button"
			class="btn btn-ghost rounded-field h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			onclick={onpostcard}
		>
			<span class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				><Icon name="image" size={20} /></span
			>
			<span class="min-w-0 flex-1 font-semibold">{m.postcard_action()}</span>
			<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
		</button>
		<button
			class="btn btn-lg w-full gap-2 {inTour ? 'btn-soft text-primary' : 'btn-primary'}"
			onclick={toggleTour}
			aria-pressed={inTour}
		>
			<Icon name={inTour ? 'check' : 'add'} size={20} />
			{inTour ? m.tour_in() : m.tour_add()}
		</button>
		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			<button
				class="btn gap-2 {visited ? 'btn-soft border-success/40 text-success' : 'btn-soft'}"
				onclick={toggleVisited}
				aria-pressed={visited}
			>
				<Icon name={visited ? 'check-circle' : 'check'} size={18} />
				{visited ? m.unmark_visited() : m.mark_visited()}
			</button>
			<button
				class="wishlist-toggle btn gap-2 {wishlisted
					? 'btn-soft border-secondary/40 text-secondary'
					: 'btn-soft'}"
				onclick={toggleWishlist}
				aria-pressed={wishlisted}
			>
				<Icon name={wishlisted ? 'star-filled' : 'star'} size={18} />
				{wishlisted ? m.unmark_wishlist() : m.mark_wishlist()}
			</button>
		</div>
	</div>
</div>

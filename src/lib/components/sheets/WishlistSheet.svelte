<script lang="ts">
	/**
	 * The "da will ich hin" menu: every place the reader starred, in one sheet. Tapping an entry
	 * jumps to the map with the place opened; the cross takes it off the list again. Rows pop in
	 * one after another so opening the sheet feels like flipping through a scrapbook.
	 */
	import { goto } from '$app/navigation';
	import { localizeHref } from '#lib/paraglide/runtime';
	import * as m from '#lib/paraglide/messages.js';
	import { localize } from '#lib/i18n';
	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { focusRequest } from '#lib/stores/focusRequest.svelte';
	import { trackEvent } from '#lib/telemetry';
	import { locations } from '#lib/data/locations';
	import { directionsUrl, type Location } from '#lib/data/types';
	import Icon from '../ui/Icon.svelte';
	import LoadingImage from '../ui/LoadingImage.svelte';
	import { thumbnail } from '#lib/photos';
	import { locationIconName } from '#lib/icons';
	import BottomSheet from './BottomSheet.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
	}

	let { open, onclose }: Props = $props();

	/** The wishlisted places, in the order they were starred. */
	const entries = $derived(locations.filter((location) => locationMarks.wishlist.has(location.id)));

	function showOnMap(location: Location) {
		onclose();
		trackEvent('wishlist_place_opened', { place: location.id });
		// The map may already be mounted under this sheet: the request store opens the place
		// there, while the URL keeps the view shareable and restorable on a fresh load.
		focusRequest.request(location.id);
		goto(localizeHref(`/?focus=${location.id}`));
	}

	function remove(location: Location) {
		locationMarks.toggleWishlist(location.id);
		trackEvent('wishlist_removed', { place: location.id });
	}
</script>

<BottomSheet {open} {onclose} title={m.wishlist_title()}>
	<div class="space-y-4">
		{#if entries.length === 0}
			<div class="flex flex-col items-center gap-3 px-4 py-10 text-center">
				<span class="bg-secondary/12 text-secondary grid h-16 w-16 place-items-center rounded-full">
					<Icon name="star" size={30} />
				</span>
				<p class="text-base-content/70 max-w-sm leading-relaxed">{m.wishlist_empty()}</p>
				<button class="btn btn-soft mt-1 gap-2" onclick={onclose}>
					<Icon name="map" size={18} />
					{m.nav_map()}
				</button>
			</div>
		{:else}
			<p class="text-base-content/65 text-sm">
				{entries.length === 1
					? m.wishlist_count_one()
					: m.wishlist_count_other({ count: entries.length })}
			</p>

			<ul class="space-y-2">
				{#each entries as location, index (location.id)}
					<li
						class="wishlist-row flex flex-wrap items-center gap-1 rounded-xl border border-white/8 bg-white/4 py-2 pr-1.5 pl-2"
						style="animation-delay: {Math.min(index, 8) * 45}ms"
					>
						<button
							type="button"
							class="flex min-w-0 flex-1 shrink basis-40 items-center gap-3 rounded-lg py-0.5 text-left"
							onclick={() => showOnMap(location)}
						>
							<LoadingImage
								src={thumbnail(location)}
								icon={locationIconName(location)}
								iconSize={22}
								class="h-12 w-12 rounded-lg ring-1 ring-white/10"
							/>
							<span class="min-w-0 flex-1">
								<span class="line-clamp-2 leading-tight font-semibold"
									>{localize(location.name)}</span
								>
								<span class="text-base-content/60 block truncate text-sm">
									{location.nearestStation}
								</span>
							</span>
						</button>
						<div class="ml-auto flex items-center gap-0.5">
							<a
								href={directionsUrl(location)}
								target="_blank"
								rel="noreferrer"
								class="btn btn-circle bg-primary/15 btn-ghost text-primary h-11 min-h-11 w-11 shrink-0"
								aria-label={m.bring_me_there()}
								title={m.bring_me_there()}
								onclick={() =>
									trackEvent('place_link_opened', { kind: 'directions', place: location.id })}
							>
								<Icon name="navigation" size={18} />
							</a>
							<button
								type="button"
								class="btn btn-circle btn-ghost text-base-content/50 hover:text-error h-11 min-h-11 w-11 shrink-0 hover:bg-white/8"
								aria-label={m.wishlist_remove()}
								title={m.wishlist_remove()}
								onclick={() => remove(location)}
							>
								<Icon name="close" size={18} />
							</button>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</BottomSheet>

<style>
	/* Rows slide up one after another when the sheet opens. */
	.wishlist-row {
		animation: row-in 0.32s var(--ease-out-soft) both;
	}

	@keyframes row-in {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
</style>

<script lang="ts">
	/** All recommendation choices, kept in a sheet so the map itself stays calm. */
	import * as m from '#lib/paraglide/messages.js';
	import Icon from '../ui/Icon.svelte';
	import { allCategories, allDurations, categoryLabel, durationLabel } from '#lib/categories';
	import type { Category, Duration } from '#lib/data/types';
	import { categoryIcons } from '#lib/icons';
	import { filters } from '#lib/stores/filters.svelte';
	import { trackEvent } from '#lib/telemetry';
	import BottomSheet from './BottomSheet.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		origin: [number, number] | null;
		locating: boolean;
		locationError: boolean;
		onuseLocation: () => void;
		onclearLocation: () => void;
		/** How many places the current choices leave on the map, shown on the done button. */
		resultCount: number;
	}

	let {
		open,
		onclose,
		origin,
		locating,
		locationError,
		onuseLocation,
		onclearLocation,
		resultCount
	}: Props = $props();

	function toggleCategory(category: Category) {
		filters.toggleCategory(category);
		trackEvent('filter_category', { category, selected: filters.categories.includes(category) });
	}

	function setDuration(duration: Duration) {
		filters.setDuration(duration);
		trackEvent('filter_duration', { duration: filters.duration ?? 'any' });
	}

	function clear() {
		filters.reset();
		onclearLocation();
		trackEvent('filters_reset', {});
	}
</script>

<BottomSheet {open} {onclose} title={m.filter_title()}>
	<div class="space-y-6">
		<p class="text-base-content/70 text-sm leading-relaxed">{m.filter_hint()}</p>

		<section>
			<h3 class="text-base-content/60 mb-2.5 text-xs font-semibold tracking-wide uppercase">
				{m.filter_categories_label()}
			</h3>
			<div class="grid grid-cols-2 gap-2">
				{#each allCategories as category (category)}
					{@const selected = filters.categories.includes(category)}
					<button
						type="button"
						class="btn h-auto min-h-11 justify-start gap-2 {selected ? 'btn-primary' : 'btn-soft'}"
						aria-pressed={selected}
						onclick={() => toggleCategory(category)}
					>
						<Icon name={categoryIcons[category]} size={19} class="shrink-0" />
						<span class="min-w-0 flex-1 text-left leading-tight whitespace-normal">
							{categoryLabel(category)}
						</span>
						{#if selected}
							<Icon name="check" size={17} class="pop-in shrink-0" />
						{/if}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h3 class="text-base-content/60 mb-2.5 text-xs font-semibold tracking-wide uppercase">
				{m.filter_duration_label()}
			</h3>
			<div class="grid grid-cols-3 gap-2">
				{#each allDurations as duration (duration)}
					<button
						type="button"
						class="btn h-auto min-h-11 justify-center gap-2 text-center text-sm {filters.duration ===
						duration
							? 'btn-primary'
							: 'btn-soft'}"
						aria-pressed={filters.duration === duration}
						onclick={() => setDuration(duration)}
					>
						<span class="leading-tight">{durationLabel(duration)}</span>
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h3 class="text-base-content/60 mb-2.5 text-xs font-semibold tracking-wide uppercase">
				{m.filter_location_label()}
			</h3>
			{#if origin}
				<div class="rounded-box bg-base-200/50 space-y-3 border border-white/8 p-3.5">
					<p class="flex items-center gap-2 text-sm">
						<span
							class="bg-primary/15 text-primary grid size-8 shrink-0 place-items-center rounded-lg"
						>
							<Icon name="location" size={17} />
						</span>
						<span class="font-semibold">{m.location_set()}</span>
						<span class="text-base-content/55 ml-auto text-xs tabular-nums">
							{origin[0].toFixed(2)}, {origin[1].toFixed(2)}
						</span>
					</p>
					<button class="btn btn-soft w-full gap-2" onclick={onclearLocation}>
						<Icon name="close" size={18} />
						{m.clear_location()}
					</button>
				</div>
			{:else}
				<button class="btn btn-soft w-full gap-2" onclick={onuseLocation} disabled={locating}>
					{#if locating}
						<span class="loading loading-sm loading-spinner"></span>
					{:else}
						<Icon name="location-filled" size={18} />
					{/if}
					{locating ? m.locating() : m.use_my_location()}
				</button>
				<p class="text-base-content/60 mt-2 text-sm leading-snug">{m.location_optional_hint()}</p>
				{#if locationError}
					<p class="text-error mt-2 flex items-center gap-1.5 text-sm">
						<Icon name="info" size={16} />
						{m.location_error()}
					</p>
				{/if}
			{/if}
		</section>

		<div class="space-y-2 border-t border-white/8 pt-5">
			<button class="btn btn-lg btn-primary w-full gap-2" onclick={onclose}>
				<Icon name="check" size={20} />
				{resultCount > 0 ? m.filter_show_results({ count: resultCount }) : m.filter_apply()}
			</button>
			{#if filters.active || origin}
				<button class="btn btn-ghost w-full" onclick={clear}>{m.reset_filters()}</button>
			{/if}
		</div>
	</div>
</BottomSheet>

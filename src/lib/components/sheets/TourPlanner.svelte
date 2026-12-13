<script lang="ts">
	/**
	 * The tour planner: a floating button once stops exist, opening a sheet where the reader
	 * orders the stops, picks walking or cycling and hands the route to Google Maps. Stops are added
	 * from the details view of any place.
	 */
	import { page } from '$app/state';
	import * as m from '#lib/paraglide/messages.js';
	import { currentLocale, localize } from '#lib/i18n';
	import { tour, tourRouteUrl } from '#lib/stores/tour.svelte';
	import { shell } from '#lib/stores/shell.svelte';
	import { filters } from '#lib/stores/filters.svelte';
	import { shareOrCopy, sharePath } from '#lib/share';
	import { buildItinerary } from '#lib/itinerary';
	import { trackEvent } from '#lib/telemetry';
	import BottomSheet from './BottomSheet.svelte';
	import Icon from '../ui/Icon.svelte';

	const open = $derived(shell.isOpen('tour'));
	let linkResult = $state<'shared' | 'copied' | 'failed' | null>(null);
	let draft = $state('');
	let textCopied = $state(false);

	const plan = $derived(tour.plan);
	const routeUrl = $derived(tourRouteUrl(plan, tour.mode));

	function openPlanner() {
		shell.open('tour');
		trackEvent('tour_opened', { stops: tour.count, mode: tour.mode });
	}

	/** A link restores these stops and the active filters in the recipient's app. */
	async function sharePlan() {
		const path = sharePath({
			tour: plan.map((stop) => stop.id),
			mode: tour.mode,
			categories: filters.categories,
			duration: filters.duration
		});
		const url = new URL(path, page.url.origin).href;
		const result = await shareOrCopy(url, m.app_name(), m.share_hint());
		linkResult = result;
		trackEvent('tour_shared', { result, stops: tour.count });
		setTimeout(() => (linkResult = null), 2600);
	}

	/** A self-serve "mini consult": the whole plan as text, with the route link attached. */
	function preparePlan() {
		const path = sharePath({
			tour: plan.map((stop) => stop.id),
			mode: tour.mode,
			categories: filters.categories,
			duration: filters.duration
		});
		draft = buildItinerary(plan, tour.mode, currentLocale(), new URL(path, page.url.origin).href);
		textCopied = false;
		trackEvent('itinerary_prepared', { stops: plan.length });
	}

	async function copyPlan() {
		try {
			await navigator.clipboard.writeText(draft);
			textCopied = true;
			trackEvent('itinerary_copied', { stops: plan.length });
			setTimeout(() => (textCopied = false), 3000);
		} catch {
			textCopied = false;
		}
	}

	async function sharePlanText() {
		if (navigator.share) {
			try {
				await navigator.share({ title: m.app_name(), text: draft });
				trackEvent('itinerary_shared', { stops: plan.length });
				return;
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') return;
			}
		}
		await copyPlan();
	}
</script>

{#if tour.count > 0}
	<button
		type="button"
		class="pop-in btn btn-primary fixed right-3 z-[1000] gap-2 rounded-full pr-4 pl-3 shadow-xl"
		style="bottom: calc(5.25rem + env(safe-area-inset-bottom))"
		onclick={openPlanner}
		aria-label={`${m.tour_title()} (${tour.count})`}
	>
		<Icon name={tour.mode === 'bike' ? 'bike' : 'walk'} size={20} />
		<span>{m.tour_title()}</span>
		<span
			class="bg-primary-content/15 grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm font-bold tabular-nums"
		>
			{tour.count}
		</span>
	</button>
{/if}

<BottomSheet {open} onclose={() => shell.close()} title={m.tour_title()}>
	<div class="space-y-5">
		<p class="text-base-content/70 text-sm">{m.tour_stops_count({ count: tour.count })}</p>

		<div class="join w-full">
			<button
				class="btn join-item h-11 flex-1 {tour.mode === 'walk' ? 'btn-primary' : 'btn-ghost'}"
				aria-pressed={tour.mode === 'walk'}
				onclick={() => tour.setMode('walk')}
			>
				<Icon name="walk" size={18} />
				{m.tour_mode_walk()}
			</button>
			<button
				class="btn join-item h-11 flex-1 {tour.mode === 'bike' ? 'btn-primary' : 'btn-ghost'}"
				aria-pressed={tour.mode === 'bike'}
				onclick={() => tour.setMode('bike')}
			>
				<Icon name="bike" size={18} />
				{m.tour_mode_bike()}
			</button>
		</div>

		{#if plan.length === 0}
			<div class="text-base-content/70 flex flex-col items-center gap-3 py-8 text-center">
				<Icon name="walk" size={36} />
				<p>{m.tour_empty()}</p>
			</div>
		{:else}
			<ol class="space-y-2">
				{#each plan as stop, index (stop.id)}
					<li
						class="rounded-box bg-base-200/50 flex flex-wrap items-center gap-2 border border-white/8 px-2 py-2"
					>
						<span
							class="bg-primary/15 text-primary grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums"
						>
							{index + 1}
						</span>
						<span class="min-w-0 flex-1 shrink basis-28 truncate font-medium">
							{localize(stop.name)}
						</span>
						<div class="ml-auto flex items-center gap-0.5">
							<button
								class="btn btn-circle btn-ghost h-11 min-h-11 w-11 disabled:opacity-30"
								onclick={() => tour.move(stop.id, -1)}
								disabled={index === 0}
								aria-label={m.tour_move_up()}
							>
								<Icon name="chevron-up" size={18} />
							</button>
							<button
								class="btn btn-circle btn-ghost h-11 min-h-11 w-11 disabled:opacity-30"
								onclick={() => tour.move(stop.id, 1)}
								disabled={index === plan.length - 1}
								aria-label={m.tour_move_down()}
							>
								<Icon name="chevron-down" size={18} />
							</button>
							<button
								class="btn btn-circle btn-ghost text-base-content/50 hover:text-error h-11 min-h-11 w-11"
								onclick={() => tour.remove(stop.id)}
								aria-label={m.tour_remove()}
							>
								<Icon name="close" size={18} />
							</button>
						</div>
					</li>
				{/each}
			</ol>

			<a
				href={routeUrl}
				target="_blank"
				rel="noreferrer"
				class="btn btn-lg btn-primary w-full gap-2"
				onclick={() => trackEvent('tour_route_opened', { stops: tour.count, mode: tour.mode })}
			>
				<Icon name="navigation" size={20} />
				{m.tour_open()}
			</a>
			{#if draft}
				<div class="rounded-box bg-base-200/50 space-y-3 border border-white/8 p-3.5">
					<p class="font-semibold">{m.consult_ready()}</p>
					<textarea
						class="textarea min-h-48 w-full resize-y font-mono text-sm"
						readonly
						value={draft}></textarea>
					<div class="grid gap-2 sm:grid-cols-2">
						<button class="btn btn-primary gap-2" onclick={sharePlanText}>
							<Icon name="arrow-right" size={19} />
							{m.consult_share()}
						</button>
						<button class="btn btn-soft gap-2" onclick={copyPlan} aria-live="polite">
							<Icon name={textCopied ? 'check' : 'text'} size={19} />
							{textCopied ? m.consult_copied() : m.consult_copy()}
						</button>
					</div>
					<button class="btn btn-ghost w-full" onclick={() => (draft = '')}>
						{m.consult_again()}
					</button>
				</div>
			{:else}
				<p class="text-base-content/60 text-center text-sm">{m.tour_open_hint()}</p>
				<button class="btn btn-soft w-full gap-2" onclick={sharePlan}>
					<Icon
						name={linkResult === 'copied' || linkResult === 'shared' ? 'check' : 'share'}
						size={19}
					/>
					<span aria-live="polite">
						{linkResult === 'copied'
							? m.share_copied()
							: linkResult === 'shared'
								? m.share_shared()
								: linkResult === 'failed'
									? m.share_failed()
									: m.share_plan()}
					</span>
				</button>
				<button class="btn btn-soft w-full gap-2" onclick={preparePlan}>
					<Icon name="text" size={19} />
					{m.consult_action()}
				</button>
				<p class="text-base-content/60 text-center text-xs">{m.consult_hint()}</p>
				<button class="btn btn-ghost w-full gap-2" onclick={() => tour.clear()}>
					<Icon name="remove" size={18} />
					{m.tour_clear()}
				</button>
			{/if}
		{/if}
	</div>
</BottomSheet>

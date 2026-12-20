<script lang="ts">
	/**
	 * The changelog as a readable page rather than a raw commit list: a searchable timeline
	 * grouped by month, with day chips and kind pills to narrow it down. Long entries fold
	 * away after a preview so the page stays scannable.
	 */
	import { onMount } from 'svelte';
	import * as m from '#lib/paraglide/messages.js';
	import { currentLocale, localize } from '#lib/i18n';
	import {
		changelog,
		countByKind,
		countChanges,
		entriesOn,
		entryDates,
		groupByMonth,
		latestDate,
		searchEntries,
		type ChangelogEntry
	} from '#lib/changelog';
	import EmptyState from '#lib/components/ui/EmptyState.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';

	type Kind = ChangelogEntry['kind'] | null;

	/** Changes shown per entry before the rest folds away behind "show all". */
	const PREVIEW = 6;

	let day = $state<string | null>(null);
	let kind = $state<Kind>(null);
	let query = $state('');
	let expanded = $state(new Set<string>());

	const marked = entryDates();
	const totalChanges = countChanges();

	const kinds: { id: Kind; label: () => string }[] = [
		{ id: null, label: m.changelog_kind_all },
		{ id: 'feature', label: m.changelog_kind_feature },
		{ id: 'fix', label: m.changelog_kind_fix },
		{ id: 'polish', label: m.changelog_kind_polish }
	];

	/** How each kind is painted: badge in the card, dot on the timeline, icon. */
	const kindStyles: Record<ChangelogEntry['kind'], { badge: string; dot: string; icon: string }> = {
		feature: { badge: 'badge-primary', dot: 'bg-primary', icon: 'bulb' },
		fix: { badge: 'badge-warning', dot: 'bg-warning', icon: 'check-circle' },
		polish: { badge: 'badge-secondary', dot: 'bg-secondary', icon: 'sparkle' }
	};

	/** Only the day narrows the kind counts: the pills show what that day still offers. */
	const dayEntries = $derived(entriesOn(day));
	const counts = $derived(countByKind(dayEntries));
	const shown = $derived(
		searchEntries(query, dayEntries).filter((entry) => !kind || entry.kind === kind)
	);
	const months = $derived(groupByMonth(shown));
	const filtered = $derived(day !== null || kind !== null || query.trim() !== '');

	function kindCount(option: Kind): number {
		return option === null ? dayEntries.length : counts[option];
	}

	/** One formatter per locale for days and months instead of a fresh Intl object per entry. */
	const dayFormat = $derived(new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium' }));
	const shortDayFormat = $derived(
		new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' })
	);
	const monthFormat = $derived(
		new Intl.DateTimeFormat(currentLocale(), { month: 'long', year: 'numeric' })
	);

	function formatDay(value: string): string {
		return dayFormat.format(new Date(`${value}T12:00:00`));
	}

	function formatShortDay(value: string): string {
		return shortDayFormat.format(new Date(`${value}T12:00:00`));
	}

	function formatMonth(key: string): string {
		return monthFormat.format(new Date(`${key}-01T12:00:00`));
	}

	function kindLabel(entryKind: ChangelogEntry['kind']): string {
		if (entryKind === 'fix') return m.changelog_kind_fix();
		if (entryKind === 'polish') return m.changelog_kind_polish();
		return m.changelog_kind_feature();
	}

	function isExpanded(date: string): boolean {
		return expanded.has(date);
	}

	function toggle(date: string) {
		const next = new Set(expanded);
		if (next.has(date)) next.delete(date);
		else next.add(date);
		expanded = next;
	}

	function resetFilters() {
		day = null;
		kind = null;
		query = '';
	}

	function pickDay(date: string) {
		day = day === date ? null : date;
	}

	// Offscreen entries skip rendering (content-visibility), so the browser's first
	// anchor scroll lands on an estimated height. Once the layout is real, scroll again
	// so a shared link like /changelog#2026-11-28 ends up exactly at that entry.
	onMount(() => {
		const id = decodeURIComponent(location.hash.slice(1));
		if (!id) return;
		requestAnimationFrame(() => {
			requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
		});
	});
</script>

<svelte:head>
	<title>{m.changelog_title()} · {m.app_name()}</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl px-4 pt-6 pb-14 sm:px-6 lg:pt-10">
	<header class="rise-in flex items-start gap-3">
		<span class="bg-primary/15 text-primary grid size-12 shrink-0 place-items-center rounded-2xl">
			<Icon name="sparkle" size={24} />
		</span>
		<div class="min-w-0">
			<h1 class="text-2xl leading-tight font-bold">{m.changelog_title()}</h1>
			<p class="text-base-content/75 mt-1 text-base leading-relaxed">{m.changelog_intro()}</p>
			<p class="text-base-content/50 mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
				<span>
					{changelog.length === 1
						? m.changelog_days_one()
						: m.changelog_days_other({ count: changelog.length })}
				</span>
				<span aria-hidden="true">·</span>
				<span>
					{totalChanges === 1
						? m.changelog_changes_one()
						: m.changelog_changes_other({ count: totalChanges })}
				</span>
			</p>
		</div>
	</header>

	<div class="mt-7 grid items-start gap-6 xl:grid-cols-[19rem_minmax(0,1fr)]">
		<aside class="space-y-3 xl:sticky xl:top-4" aria-label={m.filter_title()}>
			<div class="card bg-base-200/50 border border-white/8">
				<div class="card-body gap-4 p-3">
					<div class="input input-sm flex w-full items-center gap-2">
						<Icon name="search" size={16} class="text-base-content/50 shrink-0" />
						<input
							type="search"
							class="grow"
							placeholder={m.changelog_search_placeholder()}
							aria-label={m.changelog_search_placeholder()}
							bind:value={query}
						/>
						{#if query}
							<button
								type="button"
								class="text-base-content/50 hover:text-base-content shrink-0"
								onclick={() => (query = '')}
								aria-label={m.changelog_search_clear()}
							>
								<Icon name="close" size={14} />
							</button>
						{/if}
					</div>

					<div>
						<p
							class="text-base-content/55 mb-1.5 text-[0.7rem] font-semibold tracking-wide uppercase"
						>
							{m.changelog_kind_label()}
						</p>
						<div class="flex flex-wrap gap-1.5">
							{#each kinds as option (option.id ?? 'all')}
								{@const count = kindCount(option.id)}
								{@const active = kind === option.id}
								<button
									type="button"
									class="btn btn-sm h-8 gap-1.5 px-2.5 {active
										? 'btn-primary'
										: 'btn-ghost bg-base-300/50'} {count === 0 ? 'opacity-40' : ''}"
									aria-pressed={active}
									onclick={() => (kind = option.id)}
								>
									{option.label()}
									<span
										class="badge badge-xs border-0 {active
											? 'bg-primary-content/15'
											: 'bg-base-content/10'}"
									>
										{count}
									</span>
								</button>
							{/each}
						</div>
					</div>
					<div>
						<p
							class="text-base-content/55 mb-1.5 text-[0.7rem] font-semibold tracking-wide uppercase"
						>
							{m.changelog_day_label()}
						</p>
						<div class="flex flex-wrap gap-1.5">
							<button
								type="button"
								class="btn btn-sm h-8 px-2.5 {day === null
									? 'btn-primary'
									: 'btn-ghost bg-base-300/50'}"
								aria-pressed={day === null}
								onclick={() => (day = null)}
							>
								{m.changelog_all_days()}
							</button>
							{#each [...marked] as date (date)}
								<button
									type="button"
									class="btn btn-sm h-8 px-2.5 {day === date
										? 'btn-primary'
										: 'btn-ghost bg-base-300/50'}"
									aria-pressed={day === date}
									title={formatDay(date)}
									onclick={() => pickDay(date)}
								>
									{formatShortDay(date)}
								</button>
							{/each}
						</div>
					</div>
				</div>
			</div>
		</aside>

		<div class="min-w-0">
			<div class="mb-3 flex min-h-9 flex-wrap items-center gap-2">
				<p class="text-base-content/50 text-sm" aria-live="polite">
					{shown.length === 1
						? m.changelog_results_one()
						: m.changelog_results_other({ count: shown.length })}
				</p>
				{#if day}
					<button
						type="button"
						class="btn btn-primary btn-soft btn-xs h-6 gap-1 pr-1"
						onclick={() => (day = null)}
						aria-label="{m.changelog_clear_day()}: {formatDay(day)}"
					>
						{formatDay(day)}
						<Icon name="close" size={11} />
					</button>
				{/if}
				{#if filtered}
					<button type="button" class="btn btn-ghost btn-xs ml-auto gap-1" onclick={resetFilters}>
						<Icon name="refresh" size={13} />
						{m.reset_filters()}
					</button>
				{/if}
			</div>

			{#if shown.length === 0}
				<div class="card bg-base-200/40 border border-white/8">
					<div class="card-body py-6">
						<EmptyState
							icon="compass"
							title={m.changelog_empty_title()}
							body={m.changelog_empty()}
							actionLabel={filtered ? m.reset_filters() : ''}
							onaction={resetFilters}
						/>
					</div>
				</div>
			{:else}
				<div class="space-y-8">
					{#each months as month (month.key)}
						<section aria-labelledby={`month-${month.key}`}>
							<div class="mb-3 flex items-center gap-3">
								<h2
									id={`month-${month.key}`}
									class="text-base-content/60 text-sm font-semibold tracking-wide uppercase"
								>
									{formatMonth(month.key)}
								</h2>
								<span class="h-px min-w-4 flex-1 bg-white/10"></span>
								<span class="text-base-content/40 text-xs">{month.entries.length}</span>
							</div>

							<ol class="relative ml-1 space-y-4 border-l border-white/10 pl-5">
								{#each month.entries as entry, index (entry.date)}
									<li class="relative">
										<span
											class="ring-base-100 absolute top-5 -left-[1.5625rem] size-2.5 rounded-full ring-4 {kindStyles[
												entry.kind
											].dot}"
											aria-hidden="true"
										></span>
										<article
											id={entry.date}
											class="card rise-in bg-base-200/45 scroll-mt-24 overflow-hidden border [contain-intrinsic-size:auto_14rem] [content-visibility:auto] {entry.date ===
											latestDate
												? 'border-primary/25'
												: 'border-white/8'}"
											style="animation-delay: {Math.min(index, 6) * 40}ms"
										>
											<div class="card-body gap-3 p-4 sm:p-5">
												<header class="flex flex-wrap items-center gap-2">
													<span class="badge badge-sm gap-1 {kindStyles[entry.kind].badge}">
														<Icon name={kindStyles[entry.kind].icon} size={12} />
														{kindLabel(entry.kind)}
													</span>
													{#if entry.date === latestDate}
														<span class="badge badge-primary badge-outline badge-sm">
															{m.changelog_latest()}
														</span>
													{/if}
													<time class="text-base-content/55 ml-auto text-sm" datetime={entry.date}>
														{formatDay(entry.date)}
													</time>
												</header>

												<h3 class="text-lg leading-tight font-bold">
													{localize(entry.title)}
												</h3>

												<ul class="space-y-1.5">
													{#each isExpanded(entry.date) ? entry.changes : entry.changes.slice(0, PREVIEW) as change (change.de)}
														<li class="text-base-content/80 flex gap-2 text-sm leading-relaxed">
															<span class="text-primary mt-0.5 shrink-0">
																<Icon name="check" size={15} />
															</span>
															<span>{localize(change)}</span>
														</li>
													{/each}
												</ul>

												{#if entry.changes.length > PREVIEW}
													<button
														type="button"
														class="btn btn-ghost btn-sm text-primary -ml-2 gap-1.5 self-start"
														aria-expanded={isExpanded(entry.date)}
														onclick={() => toggle(entry.date)}
													>
														<Icon
															name={isExpanded(entry.date) ? 'chevron-up' : 'chevron-down'}
															size={15}
														/>
														{isExpanded(entry.date)
															? m.changelog_show_less()
															: m.changelog_show_all({ count: entry.changes.length })}
													</button>
												{/if}
											</div>
										</article>
									</li>
								{/each}
							</ol>
						</section>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</div>

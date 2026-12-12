<script lang="ts">
	/**
	 * The changelog as a readable page rather than a raw commit list: entries grouped by release,
	 * with a daisyUI calendar to jump to a day and a dropdown to narrow down the kind of change.
	 */
	import * as m from '#lib/paraglide/messages.js';
	import { currentLocale, localize } from '#lib/i18n';
	import {
		entriesOn,
		entryDates,
		latestDate,
		type ChangelogEntry
	} from '#lib/changelog';
	import Calendar from '#lib/components/ui/Calendar.svelte';
	import Icon from '#lib/components/ui/Icon.svelte';

	type Kind = ChangelogEntry['kind'] | null;

	let day = $state<string | null>(null);
	let kind = $state<Kind>(null);
	let kindOpen = $state(false);

	const marked = entryDates();
	const kinds: { id: Kind; label: () => string }[] = [
		{ id: null, label: m.changelog_kind_all },
		{ id: 'feature', label: m.changelog_kind_feature },
		{ id: 'fix', label: m.changelog_kind_fix },
		{ id: 'polish', label: m.changelog_kind_polish }
	];
	const currentKind = $derived(kinds.find((option) => option.id === kind) ?? kinds[0]);
	const shown = $derived(
		entriesOn(day).filter((entry) => !kind || entry.kind === kind)
	);

	function formatDay(value: string): string {
		return new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium' }).format(
			new Date(`${value}T12:00:00`)
		);
	}

	function badgeClass(entryKind: ChangelogEntry['kind']): string {
		if (entryKind === 'fix') return 'badge-warning';
		if (entryKind === 'polish') return 'badge-secondary';
		return 'badge-primary';
	}

	function kindLabel(entryKind: ChangelogEntry['kind']): string {
		if (entryKind === 'fix') return m.changelog_kind_fix();
		if (entryKind === 'polish') return m.changelog_kind_polish();
		return m.changelog_kind_feature();
	}

	function pickKind(next: Kind) {
		kind = next;
		kindOpen = false;
	}
</script>

<svelte:head>
	<title>{m.changelog_title()} · {m.app_name()}</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl px-4 pt-6 pb-14 sm:px-6 lg:pt-10">
	<header class="rise-in flex items-start gap-3">
		<span class="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary"><Icon name="sparkle" size={24} /></span>
		<div class="min-w-0">
			<div class="flex flex-wrap items-center gap-2">
				<h1 class="text-2xl leading-tight font-bold">{m.changelog_title()}</h1>
			</div>
			<p class="mt-1 text-base leading-relaxed text-base-content/75">{m.changelog_intro()}</p>
		</div>
	</header>

	<div class="mt-7 grid items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
		<div class="space-y-3 lg:sticky lg:top-4">
			<Calendar {marked} selected={day} onselect={(next) => (day = next)} initial={latestDate} />

			<details class="dropdown w-full" bind:open={kindOpen}>
				<summary class="btn w-full justify-between btn-soft">
					<span class="flex items-center gap-2">
						<Icon name="filter" size={17} />
						{m.changelog_kind_label()}: {currentKind.label()}
					</span>
					<Icon name="chevron-down" size={16} />
				</summary>
				<ul
					class="dropdown-content menu z-20 mt-2 w-full rounded-box border border-white/8 bg-base-200 p-1.5 shadow-lg"
				>
					{#each kinds as option (option.id ?? 'all')}
						<li>
							<button
								type="button"
								class:active={kind === option.id}
								onclick={() => pickKind(option.id)}
							>
								{option.label()}
							</button>
						</li>
					{/each}
				</ul>
			</details>

		</div>

		<div class="space-y-4">
			{#if shown.length === 0}
				<div class="card border border-white/8 bg-base-200/40">
					<div class="card-body items-center gap-2 py-10 text-center">
						<Icon name="compass" class="text-base-content/40" size={30} />
						<p class="text-base-content/70">{m.changelog_empty()}</p>
					</div>
				</div>
			{/if}

			{#each shown as entry, index (entry.date)}
				<article
					class="card rise-in border border-white/8 bg-base-200/45"
					style="animation-delay: {Math.min(index, 6) * 40}ms"
				>
					<div class="card-body gap-3 p-4 sm:p-5">
						<header class="flex flex-wrap items-center gap-2">
							<span class="badge badge-sm {badgeClass(entry.kind)}">{kindLabel(entry.kind)}</span>
							{#if entry.date === latestDate}
								<span class="badge badge-outline badge-sm">{m.changelog_latest()}</span>
							{/if}
							<time class="ml-auto text-sm text-base-content/55" datetime={entry.date}>
								{formatDay(entry.date)}
							</time>
						</header>
						<h2 class="text-lg leading-tight font-bold">{localize(entry.title)}</h2>
						<ul class="space-y-1.5">
							{#each entry.changes as change (change.de)}
								<li class="flex gap-2 text-sm leading-relaxed text-base-content/80">
									<span class="mt-0.5 shrink-0 text-primary">
										<Icon name="check" size={15} />
									</span>
									<span>{localize(change)}</span>
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>
	</div>
</div>

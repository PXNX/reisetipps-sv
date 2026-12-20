<script lang="ts">
	/**
	 * A compact month calendar built from daisyUI controls. It is used to jump between the days
	 * that have something to read (the changelog), so it only marks days and reports a choice.
	 */
	import * as m from '#lib/paraglide/messages.js';
	import { currentLocale } from '#lib/i18n';
	import { untrack } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		/** ISO days that carry a marker dot. */
		marked?: Set<string>;
		/** The chosen ISO day, or null for "everything". */
		selected?: string | null;
		onselect?: (day: string | null) => void;
		/** ISO day whose month is shown first. Defaults to today. */
		initial?: string;
	}

	let {
		marked = new Set<string>(),
		selected = null,
		onselect = () => {},
		initial
	}: Props = $props();

	function iso(date: Date): string {
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');
		return `${date.getFullYear()}-${month}-${day}`;
	}

	function parse(value: string | undefined): Date {
		if (!value) return new Date();
		const [year, month, day] = value.split('-').map(Number);
		return new Date(year, month - 1, day);
	}

	const start = parse(untrack(() => initial));
	let viewYear = $state(start.getFullYear());
	let viewMonth = $state(start.getMonth());

	const todayIso = iso(new Date());

	/** Six weeks, Monday first, so the grid never jumps in height between months. */
	const weeks = $derived.by(() => {
		const first = new Date(viewYear, viewMonth, 1);
		const offset = (first.getDay() + 6) % 7;
		const cells: { date: Date; iso: string; outside: boolean }[] = [];
		for (let index = 0; index < 42; index++) {
			const date = new Date(viewYear, viewMonth, index - offset + 1);
			cells.push({
				date,
				iso: iso(date),
				outside: date.getMonth() !== viewMonth
			});
		}
		return Array.from({ length: 6 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
	});

	const monthLabel = $derived(
		new Intl.DateTimeFormat(currentLocale(), { month: 'long', year: 'numeric' }).format(
			new Date(viewYear, viewMonth, 1)
		)
	);
	const weekdayLabels = $derived.by(() => {
		const format = new Intl.DateTimeFormat(currentLocale(), { weekday: 'short' });
		// 2024-01-01 was a Monday.
		return Array.from({ length: 7 }, (_, index) =>
			format.format(new Date(2024, 0, 1 + index)).replace(/\.$/, '')
		);
	});
	const dayLabel = $derived(
		new Intl.DateTimeFormat(currentLocale(), {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		})
	);

	function move(months: number) {
		const next = new Date(viewYear, viewMonth + months, 1);
		viewYear = next.getFullYear();
		viewMonth = next.getMonth();
	}

	/** The months that carry a marked day: navigation stops at the ends instead of drifting. */
	const bounds = $derived.by(() => {
		const keys = [...marked].sort();
		if (keys.length === 0) return null;
		return { first: keys[0].slice(0, 7), last: keys[keys.length - 1].slice(0, 7) };
	});

	function monthKey(date: Date): string {
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
	}

	function canMove(months: number): boolean {
		if (!bounds) return true;
		const key = monthKey(new Date(viewYear, viewMonth + months, 1));
		return key >= bounds.first && key <= bounds.last;
	}

	function choose(day: string) {
		onselect(selected === day ? null : day);
	}
</script>

<div class="card bg-base-200/50 border border-white/8">
	<div class="card-body gap-3 p-3">
		<div class="flex items-center justify-between">
			<button
				type="button"
				class="btn btn-circle btn-sm btn-ghost"
				onclick={() => move(-1)}
				disabled={!canMove(-1)}
				aria-label={m.calendar_previous_month()}
			>
				<Icon name="chevron-left" size={18} />
			</button>
			<p class="text-sm font-semibold" aria-live="polite">{monthLabel}</p>
			<button
				type="button"
				class="btn btn-circle btn-sm btn-ghost"
				onclick={() => move(1)}
				disabled={!canMove(1)}
				aria-label={m.calendar_next_month()}
			>
				<Icon name="chevron-right" size={18} />
			</button>
		</div>

		<div
			class="text-base-content/50 text-center text-[0.65rem] font-semibold tracking-wide uppercase"
		>
			{#each weekdayLabels as label (label)}
				<span class="inline-block w-[calc(100%/7)]">{label}</span>
			{/each}
		</div>

		<div>
			{#each weeks as week, weekIndex (weekIndex)}
				<div class="flex">
					{#each week as cell (cell.iso)}
						<button
							type="button"
							class="btn relative h-10 min-h-10 flex-1 border-0 bg-transparent p-0 text-xs font-medium {selected ===
							cell.iso
								? 'btn-primary'
								: cell.iso === todayIso
									? 'btn-soft text-primary'
									: 'btn-ghost'} {cell.outside ? 'opacity-35' : ''}"
							aria-pressed={selected === cell.iso}
							aria-label={dayLabel.format(cell.date)}
							onclick={() => choose(cell.iso)}
						>
							{cell.date.getDate()}
							{#if marked.has(cell.iso)}
								<span
									class="absolute bottom-1 h-1 w-1 rounded-full {selected === cell.iso
										? 'bg-primary-content'
										: 'bg-secondary'}"
								></span>
							{/if}
						</button>
					{/each}
				</div>
			{/each}
		</div>

		{#if selected}
			<button type="button" class="btn btn-sm btn-ghost w-full" onclick={() => onselect(null)}>
				{m.calendar_show_all()}
			</button>
		{/if}
	</div>
</div>

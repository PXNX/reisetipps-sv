<script lang="ts">
	/**
	 * Secondary controls live in one calm place instead of cluttering the header. The sheet is
	 * grouped by intent: appearance (text size, language), explore (passport, news, suggestions)
	 * and app info (install, privacy, credits). Every option is a large, labelled control with a
	 * visible state - no icon-only surprises.
	 */
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { localizeHref, locales, setLocale } from '#lib/paraglide/runtime';
	import { currentLocale, LOCALE_CHOICE_KEY } from '#lib/i18n';
	import { textSize, type TextSize } from '#lib/stores/textSize.svelte';
	import { installHint } from '#lib/stores/installHint.svelte';
	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { locations } from '#lib/data/locations';
	import { trackEvent } from '#lib/telemetry';
	import { mapTiles } from '#lib/mapTiles';
	import * as m from '#lib/paraglide/messages.js';
	import bodenseeLogo from '#lib/assets/bodensee-logo.webp';
	import BottomSheet from './BottomSheet.svelte';
	import Icon from '../ui/Icon.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		onopenPassport: () => void;
		onopenSuggest: () => void;
	}

	let { open, onclose, onopenPassport, onopenSuggest }: Props = $props();

	/** Each tile source's credit once, in the order the layers appear on the map. */
	const mapCredits = [
		...new Set(Object.values(mapTiles).flatMap((tile) => tile.attribution.split(', ')))
	];

	const groupHeading =
		'text-base-content/50 mb-2 px-1 text-xs font-semibold tracking-wide uppercase';
	const rowClass =
		'flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-white/5 active:bg-white/8';
	const tileClass =
		'bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl';

	const textOptions: { id: TextSize; label: () => string; preview: string }[] = [
		{ id: 'normal', label: m.settings_text_normal, preview: 'text-lg' },
		{ id: 'large', label: m.settings_text_large, preview: 'text-2xl' }
	];

	function setTextSize(size: TextSize) {
		textSize.set(size);
		trackEvent('text_size_changed', { size });
	}

	/** Share of all places the reader has already stamped, for the passport row. */
	const explored = $derived(
		locations.length === 0 ? 0 : Math.round((locationMarks.visited.size / locations.length) * 100)
	);

	/** The installed app has nothing left to install: the row disappears in standalone mode. */
	let standalone = $state(false);
	onMount(() => {
		const nav = navigator as Navigator & { standalone?: boolean };
		standalone = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
	});
</script>

<BottomSheet {open} {onclose} title={m.settings_title()}>
	<div class="space-y-6 pb-1">
		<section>
			<h3 class={groupHeading}>{m.settings_group_display()}</h3>
			<div class="rounded-box bg-base-200/40 overflow-hidden border border-white/8">
				<div class="p-4">
					<div class="flex items-center gap-2.5">
						<span class={tileClass}>
							<Icon name="text" size={20} />
						</span>
						<div class="min-w-0">
							<h4 class="text-base leading-tight font-semibold">{m.settings_text_size()}</h4>
							<p class="text-base-content/60 text-sm leading-snug">{m.settings_text_hint()}</p>
						</div>
					</div>
					<div class="join mt-3 w-full">
						{#each textOptions as option (option.id)}
							<button
								type="button"
								class="btn join-item h-12 flex-1 gap-2 {textSize.value === option.id
									? 'btn-primary'
									: 'btn-soft'}"
								aria-pressed={textSize.value === option.id}
								onclick={() => setTextSize(option.id)}
							>
								<span class="{option.preview} leading-none" aria-hidden="true">A</span>
								<span class="text-sm">{option.label()}</span>
							</button>
						{/each}
					</div>
				</div>

				<div class="border-t border-white/6 p-4">
					<div class="flex items-center gap-2.5">
						<span class={tileClass}>
							<Icon name="language" size={20} />
						</span>
						<h4 class="text-base font-semibold">{m.settings_language()}</h4>
					</div>
					<div class="join mt-3 w-full">
						{#each locales as locale (locale)}
							<button
								type="button"
								class="btn join-item h-12 flex-1 {currentLocale() === locale
									? 'btn-primary'
									: 'btn-soft'}"
								aria-current={currentLocale() === locale ? 'true' : undefined}
								onclick={() => {
									if (currentLocale() === locale) return;
									try {
										localStorage.setItem(LOCALE_CHOICE_KEY, '1');
									} catch {
										// Storage can be unavailable; the chosen locale still applies this visit.
									}
									trackEvent('language_changed', { locale });
									// Stores the choice and reloads, so every message re-renders.
									setLocale(locale);
								}}
							>
								{locale === 'de' ? 'Deutsch' : 'English'}
							</button>
						{/each}
					</div>
				</div>
			</div>
		</section>

		<section>
			<h3 class={groupHeading}>{m.settings_group_explore()}</h3>
			<div
				class="rounded-box bg-base-200/40 divide-y divide-white/6 overflow-hidden border border-white/8"
			>
				<button type="button" class={rowClass} onclick={onopenPassport}>
					<span class={tileClass}>
						<Icon name="check-circle" size={20} />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{m.passport_title()}</span>
						<span class="text-base-content/60 block text-sm leading-snug">
							{m.passport_progress({ count: locationMarks.visited.size, total: locations.length })}
						</span>
						<span
							class="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/10"
							aria-hidden="true"
						>
							<span class="bg-primary block h-full rounded-full" style="width: {explored}%"></span>
						</span>
					</span>
					<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
				</button>

				<a href={localizeHref(resolve('/changelog'))} class={rowClass}>
					<span class={tileClass}>
						<Icon name="sparkle" size={20} />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{m.settings_changelog()}</span>
						<span class="text-base-content/60 line-clamp-2 text-sm leading-snug">
							{m.changelog_intro()}
						</span>
					</span>
					<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
				</a>

				<button type="button" class={rowClass} onclick={onopenSuggest}>
					<span class={tileClass}>
						<Icon name="bulb" size={20} />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{m.suggest_title()}</span>
						<span class="text-base-content/60 line-clamp-2 text-sm leading-snug">
							{m.settings_suggest_hint()}
						</span>
					</span>
					<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
				</button>
			</div>
		</section>

		<section>
			<h3 class={groupHeading}>{m.settings_group_app()}</h3>
			<div
				class="rounded-box bg-base-200/40 divide-y divide-white/6 overflow-hidden border border-white/8"
			>
				{#if !standalone}
					<button
						type="button"
						class={rowClass}
						onclick={() => {
							onclose();
							installHint.show();
							trackEvent('install_opened_from_settings', {});
						}}
					>
						<span class={tileClass}>
							<Icon name="download" size={20} />
						</span>
						<span class="min-w-0 flex-1">
							<span class="block font-semibold">{m.settings_install()}</span>
							<span class="text-base-content/60 line-clamp-2 text-sm leading-snug">
								{m.install_hint_body()}
							</span>
						</span>
						<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
					</button>
				{/if}

				<a href={localizeHref(resolve('/privacy'))} class={rowClass}>
					<span class={tileClass}>
						<Icon name="shield" size={20} />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{m.privacy_link()}</span>
						<span class="text-base-content/60 line-clamp-2 text-sm leading-snug">
							{m.settings_privacy_hint()}
						</span>
					</span>
					<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
				</a>

				<!-- Credits for the map tiles and artwork fold away, so the sheet stays calm. -->
				<details class="group">
					<summary class="{rowClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden">
						<span class={tileClass}>
							<Icon name="info" size={20} />
						</span>
						<span class="min-w-0 flex-1 font-semibold">{m.settings_credits()}</span>
						<Icon
							name="chevron-down"
							class="text-base-content/35 shrink-0 transition-transform group-open:rotate-180"
						/>
					</summary>
					<div class="text-base-content/60 space-y-2 pt-1 pr-4 pb-4 pl-16 text-sm leading-relaxed">
						<p>{m.settings_credits_map()}: {mapCredits.join(', ')}</p>
						<p>{m.logo_credit()}</p>
					</div>
				</details>
			</div>
		</section>

		<footer class="flex items-center gap-3 px-1">
			<img src={bodenseeLogo} alt="" class="h-9 w-auto opacity-80" />
			<div class="min-w-0">
				<p class="text-sm font-semibold">{m.app_name()}</p>
				<p class="text-base-content/50 text-xs leading-snug">{m.settings_about()}</p>
			</div>
		</footer>
	</div>
</BottomSheet>

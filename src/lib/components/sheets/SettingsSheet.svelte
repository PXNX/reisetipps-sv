<script lang="ts">
	/**
	 * Secondary controls live in one calm place instead of cluttering the header:
	 * text size, language and the privacy page. Every option is a large, labelled
	 * button with a visible state — no icon-only surprises.
	 */
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { localizeHref, locales } from '#lib/paraglide/runtime';
	import { currentLocale, LOCALE_CHOICE_KEY } from '#lib/i18n';
	import { textSize } from '#lib/stores/textSize.svelte';
	import { installHint } from '#lib/stores/installHint.svelte';
	import { trackEvent } from '#lib/telemetry';
	import { mapTiles } from '#lib/mapTiles';
	import * as m from '#lib/paraglide/messages.js';
	import BottomSheet from './BottomSheet.svelte';
	import Icon from '../ui/Icon.svelte';

	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { locations } from '#lib/data/locations';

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
</script>

<BottomSheet {open} {onclose} title={m.settings_title()}>
	<div class="space-y-7">
		<section class="space-y-3">
			<div class="flex items-center gap-2.5">
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="text" size={20} />
				</span>
				<div>
					<h3 class="text-base leading-tight font-semibold">{m.settings_text_size()}</h3>
					<p class="text-base-content/60 text-sm">{m.settings_text_hint()}</p>
				</div>
			</div>
			<div class="grid grid-cols-2 gap-2">
				<button
					type="button"
					class="btn h-auto min-h-11 flex-col justify-center gap-2 py-3 {textSize.value === 'normal'
						? 'btn-primary'
						: 'btn-soft'}"
					aria-pressed={textSize.value === 'normal'}
					onclick={() => {
						textSize.set('normal');
						trackEvent('text_size_changed', { size: 'normal' });
					}}
				>
					<span class="text-xl leading-none" aria-hidden="true">A</span>
					<span class="text-sm">{m.settings_text_normal()}</span>
				</button>
				<button
					type="button"
					class="btn h-auto min-h-11 flex-col justify-center gap-2 py-3 {textSize.value === 'large'
						? 'btn-primary'
						: 'btn-soft'}"
					aria-pressed={textSize.value === 'large'}
					onclick={() => {
						textSize.set('large');
						trackEvent('text_size_changed', { size: 'large' });
					}}
				>
					<span class="text-[1.6rem] leading-none" aria-hidden="true">A</span>
					<span class="text-sm">{m.settings_text_large()}</span>
				</button>
			</div>
		</section>

		<section class="space-y-3">
			<div class="flex items-center gap-2.5">
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="language" size={20} />
				</span>
				<h3 class="text-base font-semibold">{m.settings_language()}</h3>
			</div>
			<div class="join w-full">
				{#each locales as locale (locale)}
					<a
						href={localizeHref(page.url.pathname, { locale })}
						data-sveltekit-reload
						class="btn join-item h-11 flex-1 {currentLocale() === locale
							? 'btn-primary'
							: 'btn-ghost'}"
						aria-current={currentLocale() === locale ? 'true' : undefined}
						onclick={() => {
							try {
								localStorage.setItem(LOCALE_CHOICE_KEY, '1');
							} catch {
								// Storage can be unavailable; the chosen locale still applies this visit.
							}
							trackEvent('language_changed', { locale });
						}}
					>
						{locale === 'de' ? 'Deutsch' : 'English'}
					</a>
				{/each}
			</div>
		</section>

		<section class="space-y-2 border-t border-white/8 pt-5">
			<button
				type="button"
				class="btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
				onclick={onopenPassport}
			>
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="check-circle" size={20} />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block font-semibold">{m.passport_title()}</span>
					<span class="text-base-content/60 line-clamp-2 block text-sm leading-snug">
						{m.passport_progress({ count: locationMarks.visited.size, total: locations.length })}
					</span>
				</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</button>

			<button
				type="button"
				class="btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
				onclick={onopenSuggest}
			>
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="bulb" size={20} />
				</span>
				<span class="min-w-0 flex-1 font-semibold">{m.suggest_title()}</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</button>

			<button
				type="button"
				class="btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
				onclick={() => {
					onclose();
					installHint.show();
					trackEvent('install_opened_from_settings', {});
				}}
			>
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="download" size={20} />
				</span>
				<span class="min-w-0 flex-1 font-semibold">{m.settings_install()}</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</button>

			<a
				href={localizeHref(resolve('/datenschutz'))}
				class="btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			>
				<span
					class="text-base-content/80 grid size-10 shrink-0 place-items-center rounded-xl bg-white/6"
				>
					<Icon name="shield" size={20} />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block font-semibold">{m.privacy_link()}</span>
					<span class="text-base-content/60 line-clamp-2 block text-sm leading-snug">
						{m.settings_about()}
					</span>
				</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</a>

			<a
				href={localizeHref(resolve('/changelog'))}
				class="btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
			>
				<span
					class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
				>
					<Icon name="sparkle" size={20} />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block font-semibold">{m.settings_changelog()}</span>
					<span class="text-base-content/60 line-clamp-2 block text-sm leading-snug">
						{m.changelog_intro()}
					</span>
				</span>
				<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
			</a>
		</section>

		<!-- Credits for the map tiles and artwork live here, so the map itself stays uncluttered. -->
		<section class="text-base-content/60 space-y-2 text-sm">
			<h3 class="text-base-content/60 text-xs font-semibold tracking-wide uppercase">
				{m.settings_credits()}
			</h3>
			<p>{m.settings_credits_map()}: {mapCredits.join(', ')}</p>
			<p>{m.logo_credit()}</p>
		</section>
	</div>
</BottomSheet>

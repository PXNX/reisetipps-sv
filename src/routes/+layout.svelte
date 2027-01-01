<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { browser } from '$app/env';
	import { onMount } from 'svelte';
	import { deLocalizeUrl, localizeHref } from '#lib/paraglide/runtime';
	import * as m from '#lib/paraglide/messages.js';
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import bodenseeLogo from '#lib/assets/bodensee-logo.webp';
	import GreetingSheet from '#lib/components/sheets/GreetingSheet.svelte';
	import InstallHint from '#lib/components/sheets/InstallHint.svelte';
	import ServiceWorker from '#lib/components/sheets/ServiceWorker.svelte';
	import SuggestSheet from '#lib/components/sheets/SuggestSheet.svelte';
	import { locationMarks } from '#lib/stores/locationMarks.svelte';
	import { tourState } from '#lib/stores/tourState.svelte';
	import { shell } from '#lib/stores/shell.svelte';
	import { trackEvent } from '#lib/telemetry';
	import Icon from '#lib/components/ui/Icon.svelte';

	let { children } = $props();

	// These sheets (and the tour store behind the tour planner) read the whole locations
	// dataset, which every other page would then download too. Import them the first time one
	// is opened; once shown they stay mounted so their close animation can finish. The
	// promises are cached and not reactive, so an unrelated update never re-runs the await
	// block.
	type WishlistModule = typeof import('#lib/components/sheets/WishlistSheet.svelte');
	type SettingsModule = typeof import('#lib/components/sheets/SettingsSheet.svelte');
	type PassportModule = typeof import('#lib/components/sheets/PassportSheet.svelte');
	type TourModule = typeof import('#lib/components/sheets/TourPlanner.svelte');
	let wishlistLoad: Promise<WishlistModule> | null = null;
	let settingsLoad: Promise<SettingsModule> | null = null;
	let passportLoad: Promise<PassportModule> | null = null;
	let tourLoad: Promise<TourModule> | null = null;
	function loadWishlist() {
		return (wishlistLoad ??= import('#lib/components/sheets/WishlistSheet.svelte'));
	}
	function loadSettings() {
		return (settingsLoad ??= import('#lib/components/sheets/SettingsSheet.svelte'));
	}
	function loadPassport() {
		return (passportLoad ??= import('#lib/components/sheets/PassportSheet.svelte'));
	}
	function loadTour() {
		return (tourLoad ??= import('#lib/components/sheets/TourPlanner.svelte'));
	}
	let shown = $state({ wishlist: false, settings: false, passport: false, tour: false });
	$effect(() => {
		const active = shell.active;
		if (active && active in shown) shown[active as keyof typeof shown] = true;
	});
	// The floating tour button lives inside TourPlanner and only shows once stops exist, so
	// mount the planner as soon as there are stops - and never on a page without one.
	$effect(() => {
		if (tourState.count > 0) shown.tour = true;
	});

	const path = $derived(deLocalizeUrl(page.url).pathname);
	/** On the map the header floats above the full-screen canvas instead of taking a row. */
	const onMap = $derived(path === '/');

	// Warm the lazily loaded sheets while the browser is idle. Only on the map page: it
	// already has the places dataset the sheets need, so the first tap opens instantly
	// without pulling the dataset into the changelog or privacy pages.
	onMount(() => {
		if (!browser || !onMap) return;
		const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1200));
		idle(() => {
			loadWishlist();
			loadSettings();
			loadPassport();
			loadTour();
		});
	});

	function openWishlist() {
		shell.open('wishlist');
		trackEvent('wishlist_sheet_opened', { count: locationMarks.wishlist.size });
	}

	function openSettings() {
		shell.open('settings');
		trackEvent('settings_opened', {});
	}

	function openTour() {
		shell.open('tour');
		trackEvent('tour_opened', { stops: tourState.count, mode: tourState.mode });
	}
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<div class="bg-base-100 text-base-content flex min-h-dvh">
	<!-- First stop for keyboard and switch readers: straight past the rail into the page. -->
	<a
		href="#main-content"
		class="focus:bg-primary focus:text-primary-content sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2000] focus:rounded-lg focus:px-4 focus:py-2 focus:font-semibold"
	>
		{m.skip_to_content()}
	</a>
	<!-- Desktop rail: everything the floating header holds on phones, anchored left so the
	     content keeps the full height of the window. -->
	<aside
		class="bg-base-200/40 sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-3 border-r border-white/8 p-3 lg:flex"
	>
		<a
			href={localizeHref(resolve('/'))}
			class="rounded-box flex items-center gap-2 px-2 py-2 text-lg font-bold tracking-tight"
		>
			<img src={bodenseeLogo} alt="" class="h-9 w-auto" />
			<span class="min-w-0 truncate">{m.app_name()}</span>
		</a>

		<nav class="flex min-h-0 flex-1 flex-col gap-3">
			<ul class="menu w-full gap-0.5 p-0">
				<li>
					<a
						href={localizeHref(resolve('/'))}
						class={{ 'menu-active': onMap }}
						aria-current={onMap ? 'page' : undefined}
					>
						<Icon name="map" size={19} />
						{m.nav_map()}
					</a>
				</li>
				<li>
					<button type="button" onclick={openWishlist}>
						<Icon name="star" size={19} />
						{m.nav_wishlist()}
						{#if locationMarks.wishlist.size > 0}
							<span class="badge badge-secondary badge-sm ml-auto">
								{locationMarks.wishlist.size}
							</span>
						{/if}
					</button>
				</li>
				<li>
					<button type="button" onclick={openTour}>
						<Icon name={tourState.mode === 'bike' ? 'bike' : 'walk'} size={19} />
						{m.tour_title()}
						{#if tourState.count > 0}
							<span class="badge badge-primary badge-sm ml-auto">{tourState.count}</span>
						{/if}
					</button>
				</li>
				<li>
					<button
						type="button"
						onclick={() => {
							shell.open('passport');
							trackEvent('passport_opened', {});
						}}
					>
						<Icon name="check-circle" size={19} />
						{m.passport_title()}
					</button>
				</li>
				<li>
					<button
						type="button"
						onclick={() => {
							shell.open('suggest');
							trackEvent('suggest_opened', {});
						}}
					>
						<Icon name="bulb" size={19} />
						{m.suggest_title()}
					</button>
				</li>
				<li>
					<button type="button" onclick={openSettings}>
						<Icon name="settings" size={19} />
						{m.settings_open()}
					</button>
				</li>
			</ul>

			<div class="mt-auto space-y-1 border-t border-white/8 pt-2">
				<ul class="menu w-full gap-0.5 p-0">
					<li>
						<a
							href={localizeHref(resolve('/changelog'))}
							class={{ 'menu-active': path === '/changelog' }}
							aria-current={path === '/changelog' ? 'page' : undefined}
						>
							<Icon name="sparkle" size={19} />
							{m.changelog_open()}
						</a>
					</li>
					<li>
						<a
							href={localizeHref(resolve('/privacy'))}
							class={{ 'menu-active': path === '/privacy' }}
							aria-current={path === '/privacy' ? 'page' : undefined}
						>
							<Icon name="shield" size={19} />
							{m.privacy_link()}
						</a>
					</li>
				</ul>
			</div>
		</nav>
	</aside>

	<div class="flex min-h-dvh min-w-0 flex-1 flex-col">
		<header
			class="flex items-center gap-2 px-3 py-2 lg:hidden {onMap
				? 'pointer-events-none absolute inset-x-0 top-0 z-[900]'
				: 'bg-base-100/85 sticky top-0 z-[900] border-b border-white/8 backdrop-blur-md'}"
			style="padding-top: max(0.5rem, env(safe-area-inset-top))"
		>
			{#if onMap}
				<span class="sr-only">{m.app_name()}</span>
			{:else}
				<a
					href={localizeHref(resolve('/'))}
					class="btn btn-ghost text-base-content/85 -ml-1 h-11 gap-2 px-2.5"
					aria-label={m.nav_map()}
				>
					<Icon name="arrow-left" size={18} />
					<span>{m.nav_map()}</span>
				</a>
			{/if}

			<div class="pointer-events-auto ml-auto flex items-center gap-2">
				<button
					type="button"
					class="btn btn-circle btn-ghost bg-base-100/80 text-secondary relative border border-white/8"
					onclick={openWishlist}
					aria-label="{m.nav_wishlist()}{locationMarks.wishlist.size > 0
						? ` (${locationMarks.wishlist.size})`
						: ''}"
					title={m.nav_wishlist()}
				>
					<Icon name={locationMarks.wishlist.size > 0 ? 'star-filled' : 'star'} size={21} />
					{#if locationMarks.wishlist.size > 0}
						{#key locationMarks.wishlist.size}
							<span
								class="wishlist-count bg-secondary text-secondary-content absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold shadow"
							>
								{locationMarks.wishlist.size}
							</span>
						{/key}
					{/if}
				</button>
				<button
					type="button"
					class="btn btn-circle btn-ghost bg-base-100/80 text-base-content/85 hover:text-base-content border border-white/8"
					onclick={openSettings}
					aria-label={m.settings_open()}
					title={m.settings_open()}
				>
					<Icon name="settings" size={21} />
				</button>
			</div>
		</header>

		<main id="main-content" tabindex="-1" class="min-w-0 flex-1 {onMap ? '' : 'pb-4'}">
			{@render children()}
		</main>
	</div>

	<GreetingSheet />
	<InstallHint />
	<ServiceWorker />
	{#if shown.tour}
		{#await loadTour() then { default: TourPlanner }}
			<TourPlanner />
		{/await}
	{/if}
	{#if shown.wishlist}
		{#await loadWishlist() then { default: WishlistSheet }}
			<WishlistSheet open={shell.isOpen('wishlist')} onclose={() => shell.close()} />
		{/await}
	{/if}
	{#if shown.settings}
		{#await loadSettings() then { default: SettingsSheet }}
			<SettingsSheet
				open={shell.isOpen('settings')}
				onclose={() => shell.close()}
				onopenPassport={() => {
					shell.open('passport');
					trackEvent('passport_opened', {});
				}}
				onopenSuggest={() => {
					shell.open('suggest');
					trackEvent('suggest_opened', {});
				}}
			/>
		{/await}
	{/if}
	{#if shown.passport}
		{#await loadPassport() then { default: PassportSheet }}
			<PassportSheet open={shell.isOpen('passport')} onclose={() => shell.close()} />
		{/await}
	{/if}
	<SuggestSheet open={shell.isOpen('suggest')} onclose={() => shell.close()} />
</div>

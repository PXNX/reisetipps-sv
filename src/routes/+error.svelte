<script lang="ts">
	import { browser, dev } from '$app/env';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { localizeHref } from '#lib/paraglide/runtime';
	import { trackEvent } from '#lib/telemetry';
	import Icon from '#lib/components/ui/Icon.svelte';
	import * as m from '#lib/paraglide/messages.js';

	const status = $derived(page.status);
	const isMissing = $derived(status === 404);

	/** The raw SvelteKit message only helps when it says more than the status itself. */
	const debugMessage = $derived(
		dev && page.error?.message && !/^(Not Found|\d{3})/.test(page.error.message)
			? page.error.message
			: null
	);

	$effect(() => {
		if (browser) trackEvent('error_page_shown', { status });
	});
</script>

<svelte:head>
	<title>{isMissing ? m.error_404_title() : m.error_generic_title()} · {m.app_name()}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="flex min-h-[calc(100dvh-4rem)] items-center justify-center px-5 py-10">
	<div class="rise-in w-full max-w-md text-center">
		<div class="relative mx-auto mb-6 grid h-20 w-20 place-items-center">
			<span class="bg-primary/15 absolute inset-0 rounded-full blur-2xl" aria-hidden="true"></span>
			<span
				class="border-primary/25 bg-primary/10 text-primary relative grid h-20 w-20 place-items-center rounded-full border"
			>
				<Icon name="compass" size={38} />
			</span>
		</div>
		<p class="text-primary/80 text-xs font-bold tracking-[0.18em] uppercase">
			{m.error_code({ status })}
		</p>
		<h1 class="mt-2 text-2xl leading-tight font-bold sm:text-3xl">
			{isMissing ? m.error_404_title() : m.error_generic_title()}
		</h1>
		<p class="text-base-content/75 mt-3 text-base leading-relaxed">
			{isMissing ? m.error_404_body() : m.error_generic_body()}
		</p>
		{#if debugMessage}
			<p
				class="rounded-box bg-base-200/50 text-base-content/70 mt-5 border border-white/8 p-3 text-left text-sm"
			>
				{debugMessage}
			</p>
		{/if}
		<div class="mt-7 grid gap-2.5">
			<a
				class="btn btn-lg btn-primary gap-2"
				href={localizeHref(resolve('/'))}
				onclick={() => trackEvent('error_home_clicked', { status })}
			>
				<Icon name="map" size={20} />
				{m.error_home()}
			</a>
			<button class="btn btn-lg btn-ghost gap-2" onclick={() => window.location.reload()}>
				<Icon name="refresh" size={18} />
				{m.error_reload()}
			</button>
		</div>
	</div>
</div>

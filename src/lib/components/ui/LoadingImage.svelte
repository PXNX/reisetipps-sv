<script lang="ts">
	/**
	 * A photo that shows what it is while it loads: the location's own icon pulses in
	 * the frame until the bytes arrive, then the picture fades in. A failed image keeps
	 * the icon instead of a broken-image glyph.
	 */
	import { untrack } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		src: string;
		alt?: string;
		/** Icon name for the loading state, usually the location's category icon. */
		icon?: string;
		/** Frame classes: size, rounding and ring. */
		class?: string;
		/** Extra classes on the image itself, e.g. a hover transform. */
		imgClass?: string;
		iconSize?: number;
		loading?: 'lazy' | 'eager';
	}

	let {
		src,
		alt = '',
		icon = 'compass',
		class: className = '',
		imgClass = '',
		iconSize = 22,
		loading = 'lazy'
	}: Props = $props();

	let element = $state<HTMLImageElement | null>(null);
	let loaded = $state(false);
	let failed = $state(false);

	// A new source starts a new load: show the icon again instead of the old picture.
	$effect(() => {
		src;
		untrack(() => {
			loaded = false;
			failed = false;
		});
	});

	// A cached image can finish before hydration attaches the load handler.
	$effect(() => {
		if (element?.complete && element.naturalWidth > 0) loaded = true;
	});
</script>

<span class="bg-base-300/60 relative grid shrink-0 place-items-center overflow-hidden {className}">
	{#if !loaded || failed}
		<span class="absolute inset-0 grid place-items-center" aria-hidden="true">
			<span class="text-primary/70 grid place-items-center {failed ? '' : 'image-pulse'}">
				<Icon name={icon} size={iconSize} />
			</span>
		</span>
	{/if}
	<img
		bind:this={element}
		{src}
		{alt}
		{loading}
		decoding="async"
		class="relative h-full w-full object-cover transition-opacity duration-500 ease-out {loaded &&
		!failed
			? 'opacity-100'
			: 'opacity-0'} {imgClass}"
		onload={() => (loaded = true)}
		onerror={() => (failed = true)}
	/>
</span>

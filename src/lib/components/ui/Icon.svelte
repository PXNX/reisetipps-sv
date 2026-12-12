<script lang="ts">
	/**
	 * One shared Fluent icon component. Callers use short names, so content data and templates can
	 * pick an icon without importing dozens of components individually. The SVG bodies come from
	 * the generated icon data, so every icon is a single small entry instead of one component each.
	 */
	import { fluentNames } from '#lib/icons';
	import { iconData } from '#lib/iconData';

	interface Props {
		name: string;
		class?: string;
		size?: number;
	}

	let { name, class: className = '', size = 20 }: Props = $props();

	const icon = $derived(iconData[fluentNames[name] ?? name] ?? iconData['info-20-regular']);
</script>

{#if icon}
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 {icon.width} {icon.height}"
		width={size}
		height={size}
		class={className}
		aria-hidden="true"
		focusable="false"
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- markup comes from local icon data, never user input -->
		{@html icon.body}
	</svg>
{/if}

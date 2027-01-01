<script lang="ts">
	/**
	 * One shared Fluent icon component. Callers use short names, so content data and templates can
	 * pick an icon without importing dozens of components individually. The SVG bodies come from
	 * the generated icon data, so every icon is a single small entry instead of one component each.
	 */
	import { iconData, loadEmojiIcons } from '#lib/iconData';
	import { fluentNames } from '#lib/iconNames';

	interface Props {
		name: string;
		class?: string;
		size?: number;
	}

	let { name, class: className = '', size = 20 }: Props = $props();

	/** The long name behind the short name callers use, e.g. `star` -> `star-20-regular`. */
	const iconName = $derived(fluentNames[name] ?? name);
	const icon = $derived(iconData[iconName] ?? iconData['info-20-regular']);

	/**
	 * Paint the SVG body after hydration. Rendering it through {@html} would compare the raw
	 * string against the browser-normalised server markup and warn on every icon; an action sets
	 * the same trusted, local markup once the DOM is ready instead.
	 *
	 * Emoji bodies live in a separate chunk (see iconData.ts), so an emoji paints a second time
	 * when that chunk arrives. Keeping this inside the action means callers stay unchanged and
	 * only this node is touched.
	 */
	function paint(node: SVGElement, initial: string) {
		let current = initial;

		function render() {
			const entry = iconData[current] ?? iconData['info-20-regular'];
			node.innerHTML = entry?.body ?? '';
		}

		function load() {
			const wanted = current;
			if (!wanted.startsWith('emoji:') || iconData[wanted]?.body) return;
			loadEmojiIcons().then(() => {
				// Skip the repaint if the icon changed while the chunk was loading.
				if (current === wanted) render();
			});
		}

		render();
		load();
		return {
			update(next: string) {
				current = next;
				render();
				load();
			}
		};
	}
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
		use:paint={iconName}
	></svg>
{/if}

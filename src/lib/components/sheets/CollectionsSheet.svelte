<script lang="ts">
	/** Hand-picked mini collections: a gentler way in than a long list of every place. */
	import * as m from '#lib/paraglide/messages.js';
	import { collections } from '#lib/collections';
	import { seasonalGuideFor, weatherGuides } from '#lib/miniGuides';
	import { localize } from '#lib/i18n';
	import { trackEvent } from '#lib/telemetry';
	import Icon from '../ui/Icon.svelte';
	import BottomSheet from './BottomSheet.svelte';

	interface Props {
		open: boolean;
		onclose: () => void;
		onselect: (id: string) => void;
	}

	let { open, onclose, onselect }: Props = $props();

	const nowGuide = $derived(seasonalGuideFor());
	const guides = $derived([nowGuide, ...weatherGuides]);

	function select(id: string) {
		trackEvent('collection_opened', { collection: id });
		onselect(id);
	}
</script>

<BottomSheet {open} {onclose} title={m.collections_title()}>
	<div class="space-y-4">
		<p class="text-base-content/70 text-sm leading-relaxed">{m.collections_hint()}</p>
		<section class="space-y-2">
			<h3 class="text-base-content/60 text-xs font-semibold tracking-wide uppercase">
				{m.guides_now()}
			</h3>
			{#each guides as guide (guide.id)}
				<button
					type="button"
					class="rise-in btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
					onclick={() => select(guide.id)}
				>
					<span
						class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
					>
						<Icon name={guide.icon} size={22} />
					</span>
					<span class="min-w-0 flex-1">
						<span class="line-clamp-2 block leading-tight font-semibold">
							{localize(guide.title)}
						</span>
						<span class="text-base-content/65 line-clamp-2 block text-sm leading-snug">
							{localize(guide.subtitle)}
						</span>
					</span>
					<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
				</button>
			{/each}
		</section>

		<section class="space-y-2 border-t border-white/8 pt-4">
			<h3 class="text-base-content/60 text-xs font-semibold tracking-wide uppercase">
				{m.collections_section()}
			</h3>
			<ul class="space-y-2">
				{#each collections as collection, index (collection.id)}
					<li>
						<button
							type="button"
							class="rise-in btn rounded-field btn-ghost h-auto w-full flex-nowrap justify-start gap-3 px-3 py-2.5 text-left font-normal"
							style="animation-delay: {Math.min(index, 6) * 45}ms"
							onclick={() => select(collection.id)}
						>
							<span
								class="bg-primary/15 text-primary grid size-10 shrink-0 place-items-center rounded-xl"
							>
								<Icon name={collection.icon} size={22} />
							</span>
							<span class="min-w-0 flex-1">
								<span class="line-clamp-2 block leading-tight font-semibold">
									{localize(collection.title)}
								</span>
								<span class="text-base-content/65 line-clamp-2 block text-sm leading-snug">
									{localize(collection.subtitle)} · {collection.placeIds.length}
								</span>
							</span>
							<Icon name="chevron-right" class="text-base-content/35 shrink-0" />
						</button>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</BottomSheet>

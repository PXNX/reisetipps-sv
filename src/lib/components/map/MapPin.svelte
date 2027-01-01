<script lang="ts">
	import { Marker, DivIcon } from 'sveaflet';
	import type { Marker as LeafletMarker } from 'leaflet';
	import type { Location } from '#lib/data/types';
	import { localize } from '#lib/i18n';
	import { fluentImg, locationIconName } from '#lib/icons';

	interface Props {
		location: Location;
		index: number;
		pinClasses: string;
		onselect: (location: Location) => void;
	}

	let { location, index, pinClasses, onselect }: Props = $props();

	let marker = $state<LeafletMarker>();

	// Visited, wishlist, highlight and near are pure CSS state on the pin. Updating the live icon
	// element keeps Leaflet's listeners and the drop animation, instead of rebuilding the icon via
	// Marker.setIcon every time a pin's classes change (once per tap, and for all near pins when
	// the GPS origin arrives).
	$effect(() => {
		const instance = marker;
		const classes = pinClasses;
		if (!instance || !classes) return;
		const apply = () => applyPinClasses(instance, classes);
		apply();
		// Leaflet builds a fresh icon element whenever the marker re-enters the map.
		instance.on('add', apply);
		return () => {
			instance.off('add', apply);
		};
	});

	function applyPinClasses(instance: LeafletMarker, classes: string) {
		const element = instance.getElement();
		if (!element) return;
		// Only touch our own classes; Leaflet keeps its bookkeeping classes on the same element.
		for (const name of [...element.classList]) {
			if (name.startsWith('map-pin')) element.classList.remove(name);
		}
		for (const name of classes.split(' ')) {
			if (name) element.classList.add(name);
		}
	}
</script>

<Marker
	latLng={location.coordinates}
	options={{ keyboard: true, riseOnHover: true }}
	onclick={() => onselect(location)}
	bind:instance={marker}
>
	<DivIcon
		options={{
			className: pinClasses,
			iconSize: [30, 36],
			iconAnchor: [15, 34]
		}}
		style="--pin-delay: {Math.min(index, 24) * 12}ms"
	>
		{@html fluentImg(locationIconName(location), 16)}
		<!-- No hover tooltip; the name is still announced to screen readers. -->
		<span class="sr-only">{localize(location.name)}</span>
	</DivIcon>
</Marker>

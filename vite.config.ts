import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapterVercel from '@sveltejs/adapter-vercel';
import adapterBun from '@sveltejs/adapter-bun';
import { withPwa } from '@vite-pwa/sveltekit';

export default defineConfig({
	plugins: [
		tailwindcss(),
		withPwa(
			{
				// Every page is static HTML.
				prerender: { entries: ['*'] },
				// Absolute URLs: the service worker then registers at /sw.js with scope / from every
				// page, instead of a path relative to the current URL.
				paths: { relative: false },
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				adapter: process.env.VERCEL
					? adapterVercel({ runtime: 'bun1.x' })
					: adapterBun({ buildOptions: { compile: { aot: true } } })
			},
			{
				registerType: 'prompt',
				manifest: {
					id: '/',
					name: 'Bodensee Guide',
					short_name: 'Bodensee',
					description:
						'Persönliche Empfehlungen rund um den Bodensee – für unterwegs, auch offline.',
					lang: 'de',
					start_url: '/',
					scope: '/',
					display: 'standalone',
					theme_color: '#0b1f33',
					background_color: '#0b1f33',
					icons: [
						{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
						{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
						{
							src: '/icons/maskable-512.png',
							sizes: '512x512',
							type: 'image/png',
							purpose: 'maskable'
						}
					]
				},
				generateSW: {
					globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
					// The prerendered pages are precached too, so an installed app opens instantly and
					// still opens offline; each clean URL (/en, /changelog) matches its page exactly.
					// Thumbnails are tiny and precached for offline lists; the larger photos are cached
					// once a place has been opened instead of all being downloaded on install.
					globIgnores: [
						'**/images/medium/**',
						'**/images/large/**',
						'**/images/locations/**',
						'**/icon.svg'
					],
					runtimeCaching: [
						{
							urlPattern: ({ url }) =>
								url.pathname.startsWith('/images/medium/') ||
								url.pathname.startsWith('/images/large/') ||
								url.pathname.startsWith('/images/locations/'),
							handler: 'CacheFirst',
							options: {
								cacheName: 'place-photos',
								// 202 medium/large copies exist, plus originals opened from the map.
								expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 90 }
							}
						},
						{
							// Map tiles change rarely. A generous, bounded cache keeps panning fast and
							// lets the map work offline once an area has been visited.
							// Tiles are fetched with CORS, so only real 200 responses are stored. Opaque responses
							// count as several MB each against the storage quota and got the cache evicted.
							urlPattern: /^https:\/\/(?:[a-c]\.)?tile\.openstreetmap\.org\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'map-tiles-standard',
								expiration: {
									maxEntries: 3000,
									maxAgeSeconds: 60 * 60 * 24 * 60,
									purgeOnQuotaError: true
								},
								cacheableResponse: { statuses: [200] }
							}
						},
						{
							urlPattern: /^https:\/\/[a-z]\.tile\.opentopomap\.org\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'map-tiles-terrain',
								expiration: {
									maxEntries: 1500,
									maxAgeSeconds: 60 * 60 * 24 * 60,
									purgeOnQuotaError: true
								},
								cacheableResponse: { statuses: [200] }
							}
						},
						{
							urlPattern: /^https:\/\/tileserver\.memomaps\.de\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'map-tiles-transit',
								// This server has no CORS, so responses are opaque: keep the count modest.
								expiration: {
									maxEntries: 400,
									maxAgeSeconds: 60 * 60 * 24 * 60,
									purgeOnQuotaError: true
								},
								cacheableResponse: { statuses: [0, 200] }
							}
						},
						{
							urlPattern: /^https:\/\/upload\.wikimedia\.org\/.*/i,
							handler: 'CacheFirst',
							options: {
								cacheName: 'location-photos',
								expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 90 },
								cacheableResponse: { statuses: [0, 200] }
							}
						}
					]
				},
				pwaAssets: { disabled: true },
				devOptions: { enabled: false }
			}
		),

		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			emitTsDeclarations: true,
			// No `url` strategy: the locale never appears in the path. An explicit
			// choice in Settings wins, then the browser language, then German.
			strategy: ['localStorage', 'preferredLanguage', 'baseLocale']
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	},

	server: {
		watch: {
			ignored: (path) =>
				/[\\/](node_modules|\.git|build|dist|\.vercel)[\\/]/.test(path) ||
				(path.includes('.svelte-kit') && !path.includes('paraglide'))
		}
	}
});

import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
	site: 'https://legendaryrylex.github.io',
	base: '/talia',
	integrations: [
		starlight({
			title: 'TALIA',
			customCss: ['./src/styles/theme.css'],
			head: [
				{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } },
				{ tag: 'script', content: readFileSync(new URL('./src/scripts/zoom.js', import.meta.url), 'utf8') },
			],
			sidebar: [
				{ label: 'Home', link: '/' },
				{ label: 'Getting started', link: '/getting-started/' },
				{ label: 'Architecture', link: '/architecture/' },
				{ label: 'Adding a module', link: '/adding-a-module/' },
				{ label: 'Interfaces reference', collapsed: true, items: [{ autogenerate: { directory: 'interfaces' } }] },
				{ label: 'Conventions', link: '/conventions/' },
				{ label: 'Audit', collapsed: true, items: [{ autogenerate: { directory: 'audit' } }] },
				{ label: 'Changes', link: '/changes/' },
			],
		}),
	],
});

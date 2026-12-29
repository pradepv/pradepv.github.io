import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://pradepv.github.io',
  integrations: [sitemap()],
});

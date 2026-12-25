import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

const siteUrl = process.env.PUBLIC_SITE_URL?.trim() || 'https://estatehomerealtor.com';

export default defineConfig({
  site: siteUrl,
  output: 'server',
  session: false,
  trailingSlash: 'always',
  adapter: cloudflare({
    imageService: {
      build: 'compile',
      runtime: 'passthrough',
    },
    prerenderEnvironment: 'node',
  }),
  vite: {
    plugins: [tailwindcss()],
  },
  security: {
    checkOrigin: true,
  },
  prefetch: {
    defaultStrategy: 'hover',
  },
});

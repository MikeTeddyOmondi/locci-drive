import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
	// Where /api goes in dev: the local function (`pnpm dev:api`) by default, or a
	// deployed one, e.g. https://functions.locci.cloud/invoke/<project>/locci-drive-api
	const target = new URL(loadEnv(mode, process.cwd(), '').API_URL || 'http://localhost:3489');
	const base = target.pathname.replace(/\/+$/, '');

	return {
		plugins: [tailwindcss(), sveltekit()],
		server: {
			proxy: {
				'/api': {
					target: target.origin,
					changeOrigin: true,
					rewrite: (path) => base + path.replace(/^\/api/, '')
				}
			}
		}
	};
});

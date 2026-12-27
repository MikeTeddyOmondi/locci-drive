import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// The plugin-timings table is advice for slow plugins, not a problem; it only adds noise to deploy logs.
	build: { rolldownOptions: { checks: { bundlerTimings: false } } }
});

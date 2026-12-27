import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
		// SvelteKit 2.x generates a root component with {@const}, which Svelte 5.63 flags in runes mode.
		// shortcut: hides only that warning in Kit's generated files; drop this when moving to SvelteKit 3, which no longer generates it.
		warningFilter: (w) => !(w.code === 'const_tag_deprecated' && w.filename?.includes('.svelte-kit/generated'))
	},
	kit: {
		// A Node server rather than static files, so it can proxy /api (src/hooks.server.ts).
		adapter: adapter()
	}
};

export default config;

import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		// A Node server rather than static files, so it can proxy /api (src/hooks.server.ts).
		adapter: adapter()
	}
};

export default config;

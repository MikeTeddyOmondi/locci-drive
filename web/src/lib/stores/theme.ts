import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type Theme = 'gruvbox-light' | 'gruvbox-dark' | 'classic';

// app.html reads the same key before first paint, so a saved theme never flashes.
const STORAGE_KEY = 'locci-drive-theme';
const CLASSES: Record<Theme, string | null> = {
	'gruvbox-light': null, // the :root palette
	'gruvbox-dark': 'theme-gruvbox-dark',
	classic: 'theme-classic'
};

function saved(): Theme {
	const t = browser ? localStorage.getItem(STORAGE_KEY) : null;
	return t === 'gruvbox-dark' || t === 'classic' ? t : 'gruvbox-light';
}

function apply(theme: Theme) {
	const root = document.documentElement;
	for (const c of Object.values(CLASSES)) if (c) root.classList.remove(c);
	const c = CLASSES[theme];
	if (c) root.classList.add(c);
}

function createThemeStore() {
	const { subscribe, set } = writable<Theme>(saved());
	return {
		subscribe,
		set(theme: Theme) {
			if (browser) {
				localStorage.setItem(STORAGE_KEY, theme);
				apply(theme);
			}
			set(theme);
		},
		init() {
			if (browser) apply(saved());
		}
	};
}

export const themeStore = createThemeStore();

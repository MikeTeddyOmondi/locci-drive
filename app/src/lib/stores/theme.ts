import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export type Theme = 'default' | 'gruvbox-light' | 'gruvbox-dark';

const STORAGE_KEY = 'locci-drive-theme';

function createThemeStore() {
	const initial: Theme = browser
		? ((localStorage.getItem(STORAGE_KEY) as Theme) ?? 'default')
		: 'default';

	const { subscribe, set } = writable<Theme>(initial);

	return {
		subscribe,
		set(theme: Theme) {
			if (browser) {
				localStorage.setItem(STORAGE_KEY, theme);
				document.body.classList.remove('theme-gruvbox-light', 'theme-gruvbox-dark');
				if (theme === 'gruvbox-light') document.body.classList.add('theme-gruvbox-light');
				if (theme === 'gruvbox-dark') document.body.classList.add('theme-gruvbox-dark');
			}
			set(theme);
		},
		init() {
			if (browser) {
				const saved = (localStorage.getItem(STORAGE_KEY) as Theme) ?? 'default';
				document.body.classList.remove('theme-gruvbox-light', 'theme-gruvbox-dark');
				if (saved === 'gruvbox-light') document.body.classList.add('theme-gruvbox-light');
				if (saved === 'gruvbox-dark') document.body.classList.add('theme-gruvbox-dark');
				set(saved);
			}
		}
	};
}

export const themeStore = createThemeStore();

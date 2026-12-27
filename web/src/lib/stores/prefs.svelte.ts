import { browser } from '$app/environment';

// Device preferences, kept in localStorage (there is no server-side profile).
const KEY = 'locci-drive-prefs';
const defaults = { confirmDelete: true, thumbnails: true };

function load(): typeof defaults {
	try {
		return { ...defaults, ...(browser ? JSON.parse(localStorage.getItem(KEY) ?? '{}') : {}) };
	} catch {
		return { ...defaults };
	}
}

export const prefs = $state(load());

export function savePrefs() {
	if (browser) localStorage.setItem(KEY, JSON.stringify(prefs));
}

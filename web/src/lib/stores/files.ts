import { writable } from 'svelte/store';

export interface FileObj {
	name: string;
	size: number;
	lastModified?: string;
	[key: string]: unknown;
}

export const filesStore = writable<FileObj[]>([]);

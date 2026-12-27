import { generatePresignedUrl, uploadFileToPresignedUrl, checkFileUpload } from '$lib/api.js';

export const MAX_SIZE = 15 * 1024 * 1024; // 15MB

export type UploadStatus = 'uploading' | 'processing' | 'done' | 'error';

export interface Upload {
	id: number;
	name: string;
	size: number;
	progress: number; // 0..1 of the PUT
	status: UploadStatus;
	error?: string;
}

let nextId = 1;

/** Every upload this session, newest first, for the bottom-right panel. */
export const uploads = $state<Upload[]>([]);

/** Queue files; each runs on its own. onDone fires after each successful file. */
export function startUploads(files: File[], onDone: () => void) {
	for (const file of files) {
		uploads.unshift({ id: nextId++, name: file.name, size: file.size, progress: 0, status: 'uploading' });
		// Read it back through the proxy so the updates below are reactive.
		const u = uploads[0];
		if (file.size > MAX_SIZE) {
			u.status = 'error';
			u.error = 'Over the 15 MB limit';
			continue;
		}
		run(u, file, onDone);
	}
}

async function run(u: Upload, file: File, onDone: () => void) {
	try {
		const url = await generatePresignedUrl(file.name, file.type || 'application/octet-stream');
		await uploadFileToPresignedUrl(url, file, (f) => (u.progress = f));
		// The object is in storage; wait until the API lists it.
		u.status = 'processing';
		await checkFileUpload(file.name);
		u.status = 'done';
		onDone();
	} catch (e) {
		u.status = 'error';
		u.error = e instanceof Error ? e.message : 'Upload failed';
	}
}

export function clearFinished() {
	for (let i = uploads.length - 1; i >= 0; i--) {
		if (uploads[i].status === 'done' || uploads[i].status === 'error') uploads.splice(i, 1);
	}
}

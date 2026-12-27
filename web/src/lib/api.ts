import { goto } from '$app/navigation';
import type { FileObj } from './stores/files';

// The drive API, proxied under this app's own origin (vite.config.ts in dev,
// nginx in the image) so the HttpOnly session cookie stays first-party.
const BASE_URL = '/api';

/** fetch against the API; a 401 means the session is gone, so go sign in. */
async function api(path: string, init?: RequestInit): Promise<Response> {
	const res = await fetch(`${BASE_URL}${path}`, init);
	if (res.status === 401 && !path.startsWith('/auth/')) {
		await goto('/');
		throw new Error('Signed out');
	}
	return res;
}

async function sendCredentials(path: string, email: string, password: string): Promise<string> {
	const res = await api(path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email, password })
	});
	const data: { email?: string; error?: string } = await res.json();
	if (!res.ok) throw new Error(data.error ?? 'Sign in failed');
	return data.email!;
}

export const signUp = (email: string, password: string) => sendCredentials('/auth/signup', email, password);
export const signIn = (email: string, password: string) => sendCredentials('/auth/login', email, password);

/** The signed-in email, or null. */
export async function currentUser(): Promise<string | null> {
	const res = await api('/auth/me');
	return res.ok ? ((await res.json()) as { email: string }).email : null;
}

export async function signOut(): Promise<void> {
	await api('/auth/logout', { method: 'POST' });
}

export async function getFiles(): Promise<FileObj[]> {
	const res = await api(`/get-files`);
	if (!res.ok) throw new Error('Failed to fetch files');
	const data: Record<string, FileObj[]> = await res.json();
	return Object.values(data).flat();
}

export async function generatePresignedUrl(
	filename: string,
	contentType: string
): Promise<string> {
	const params = new URLSearchParams({ filename, contentType });
	const res = await api(`/generate-presigned-url?${params}`);
	if (!res.ok) throw new Error('Failed to generate presigned URL');
	const data: { data: { url: string } } = await res.json();
	return data.data.url;
}

/** PUT a file to a presigned URL; XHR rather than fetch, because fetch cannot report upload progress. */
export async function uploadFileToPresignedUrl(
	url: string,
	file: File,
	onProgress?: (fraction: number) => void
): Promise<void> {
	const put = () =>
		new Promise<number>((resolve, reject) => {
			const xhr = new XMLHttpRequest();
			xhr.open('PUT', url);
			// The type is part of the signature, so it must match what was presigned.
			xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
			xhr.upload.onprogress = (e) => {
				if (e.lengthComputable) onProgress?.(e.loaded / e.total);
			};
			xhr.onload = () => resolve(xhr.status);
			xhr.onerror = () => reject(new Error('Upload failed'));
			xhr.send(file);
		});
	let status = await put();
	// A bucket key's first write can get a one-off 503 from storage; retry once.
	if (status === 503) status = await put();
	if (status < 200 || status >= 300) throw new Error('Upload failed');
	onProgress?.(1);
}

export async function checkFileUpload(filename: string): Promise<boolean> {
	const maxAttempts = 10;
	for (let i = 0; i < maxAttempts; i++) {
		await new Promise((r) => setTimeout(r, 3000));
		const res = await api(`/check-file-upload/${encodeURIComponent(filename)}`);
		if (res.ok) return true;
	}
	return false;
}

export async function generateDownloadUrl(object: string): Promise<string> {
	const params = new URLSearchParams({ object });
	const res = await api(`/generate-download-url?${params}`);
	if (!res.ok) throw new Error('Failed to generate download URL');
	const data: { url: string } = await res.json();
	return data.url;
}

export async function deleteFile(name: string): Promise<void> {
	const res = await api(`/files/${encodeURIComponent(name)}`, { method: 'DELETE' });
	if (!res.ok) throw new Error('Delete failed');
}

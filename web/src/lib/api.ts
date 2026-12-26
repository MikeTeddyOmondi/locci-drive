import type { FileObj } from './stores/files';

// The drive API (a Locci Function). Set VITE_API_URL at build time for a deployed API.
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3489').replace(/\/+$/, '');

export async function getFiles(): Promise<FileObj[]> {
	const res = await fetch(`${BASE_URL}/get-files`);
	if (!res.ok) throw new Error('Failed to fetch files');
	const data: Record<string, FileObj[]> = await res.json();
	return Object.values(data).flat();
}

export async function generatePresignedUrl(
	filename: string,
	contentType: string
): Promise<string> {
	const params = new URLSearchParams({ filename, contentType });
	const res = await fetch(`${BASE_URL}/generate-presigned-url?${params}`);
	if (!res.ok) throw new Error('Failed to generate presigned URL');
	const data: { data: { url: string } } = await res.json();
	return data.data.url;
}

export async function uploadFileToPresignedUrl(url: string, file: File): Promise<void> {
	// The type is part of the signature, so it must match what was presigned.
	const put = () =>
		fetch(url, {
			method: 'PUT',
			body: file,
			headers: { 'Content-Type': file.type || 'application/octet-stream' }
		});
	let res = await put();
	// A bucket key's first write can get a one-off 503 from storage; retry once.
	if (res.status === 503) res = await put();
	if (!res.ok) throw new Error('Upload failed');
}

export async function checkFileUpload(filename: string): Promise<boolean> {
	const maxAttempts = 10;
	for (let i = 0; i < maxAttempts; i++) {
		await new Promise((r) => setTimeout(r, 3000));
		const res = await fetch(`${BASE_URL}/check-file-upload/${encodeURIComponent(filename)}`);
		if (res.ok) return true;
	}
	return false;
}

export async function generateDownloadUrl(object: string): Promise<string> {
	const params = new URLSearchParams({ object });
	const res = await fetch(`${BASE_URL}/generate-download-url?${params}`);
	if (!res.ok) throw new Error('Failed to generate download URL');
	const data: { url: string } = await res.json();
	return data.url;
}

export async function deleteFile(name: string): Promise<void> {
	const res = await fetch(`${BASE_URL}/files/${encodeURIComponent(name)}`, { method: 'DELETE' });
	if (!res.ok) throw new Error('Delete failed');
}

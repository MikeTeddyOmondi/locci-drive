<script lang="ts">
	import { generatePresignedUrl, uploadFileToPresignedUrl, checkFileUpload } from '$lib/api.js';

	const MAX_SIZE = 15 * 1024 * 1024; // 15MB

	interface Props {
		onuploaded: () => void;
	}

	let { onuploaded }: Props = $props();

	let isDragOver = $state(false);
	let uploading = $state(false);
	let error = $state('');
	let fileInputRef = $state<HTMLInputElement | null>(null);

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		isDragOver = true;
	}

	function handleDragLeave() {
		isDragOver = false;
	}

	async function handleDrop(e: DragEvent) {
		e.preventDefault();
		isDragOver = false;
		const files = Array.from(e.dataTransfer?.files ?? []);
		if (files.length > 0) await uploadFiles(files);
	}

	async function handleFileChange(e: Event) {
		const input = e.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (files.length > 0) await uploadFiles(files);
		input.value = '';
	}

	async function uploadFiles(files: File[]) {
		error = '';
		for (const file of files) {
			if (file.size > MAX_SIZE) {
				error = `"${file.name}" exceeds the 15MB size limit.`;
				return;
			}
		}

		uploading = true;
		try {
			for (const file of files) {
				const url = await generatePresignedUrl(file.name, file.type || 'application/octet-stream');
				await uploadFileToPresignedUrl(url, file);
				await checkFileUpload(file.name);
			}
			onuploaded();
		} catch (e) {
			error = e instanceof Error ? e.message : 'Upload failed. Please try again.';
		} finally {
			uploading = false;
		}
	}
</script>

<div
	class="mx-4 my-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-8 cursor-pointer transition-colors"
	class:bg-muted={isDragOver}
	style="border-color: hsl(var(--border));"
	role="button"
	tabindex="0"
	ondragover={handleDragOver}
	ondragleave={handleDragLeave}
	ondrop={handleDrop}
	onclick={() => fileInputRef?.click()}
	onkeydown={(e) => e.key === 'Enter' && fileInputRef?.click()}
>
	<input
		bind:this={fileInputRef}
		type="file"
		multiple
		class="hidden"
		onchange={handleFileChange}
	/>

	{#if uploading}
		<div class="flex flex-col items-center gap-2">
			<svg
				class="animate-spin h-8 w-8"
				style="color: hsl(var(--primary));"
				xmlns="http://www.w3.org/2000/svg"
				fill="none"
				viewBox="0 0 24 24"
			>
				<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
				<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
			</svg>
			<p class="text-sm text-muted-foreground">Uploading...</p>
		</div>
	{:else}
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="40"
			height="40"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="mb-3"
			style="color: hsl(var(--muted-foreground));"
		>
			<polyline points="16 16 12 12 8 16"></polyline>
			<line x1="12" y1="12" x2="12" y2="21"></line>
			<path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
		</svg>
		<p class="text-sm font-medium">Drag & Drop files or Click to Upload</p>
		<p class="text-xs text-muted-foreground mt-1">Maximum file size: 15MB</p>
	{/if}

	{#if error}
		<p class="mt-2 text-sm font-medium" style="color: hsl(var(--destructive));">{error}</p>
	{/if}
</div>

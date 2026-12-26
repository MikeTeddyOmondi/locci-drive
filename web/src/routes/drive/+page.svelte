<script lang="ts">
	import { onMount } from 'svelte';
	import { filesStore } from '$lib/stores/files.js';
	import { getFiles } from '$lib/api.js';
	import {
		generatePresignedUrl,
		uploadFileToPresignedUrl,
		checkFileUpload
	} from '$lib/api.js';
	import Header from '$lib/components/Header.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import UploadZone from '$lib/components/UploadZone.svelte';
	import FileList from '$lib/components/FileList.svelte';

	let sidebarOpen = $state(true);
	let files = $state<typeof $filesStore>([]);
	let usedBytes = $state(0);
	let loadError = $state('');

	filesStore.subscribe((f) => {
		files = f;
		usedBytes = f.reduce((sum, file) => sum + (file.size ?? 0), 0);
	});

	async function fetchFiles() {
		try {
			loadError = '';
			const result = await getFiles();
			filesStore.set(result);
		} catch (e) {
			loadError = e instanceof Error ? e.message : 'Failed to load files';
			filesStore.set([]);
		}
	}

	async function handleSidebarUpload(uploadedFiles: File[]) {
		const MAX_SIZE = 15 * 1024 * 1024;
		for (const file of uploadedFiles) {
			if (file.size > MAX_SIZE) return;
		}
		try {
			for (const file of uploadedFiles) {
				const url = await generatePresignedUrl(
					file.name,
					file.type || 'application/octet-stream'
				);
				await uploadFileToPresignedUrl(url, file);
				await checkFileUpload(file.name);
			}
			await fetchFiles();
		} catch (e) {
			console.error('Upload failed', e);
		}
	}

	async function handleUploaded() {
		filesStore.set([]);
		await fetchFiles();
	}

	function toggleSidebar() {
		sidebarOpen = !sidebarOpen;
	}

	onMount(() => {
		fetchFiles();
	});
</script>

<svelte:head>
	<title>My Drive — Locci Drive</title>
</svelte:head>

<div class="flex flex-col h-screen overflow-hidden" style="background: hsl(var(--background));">
	<!-- Header -->
	<Header onToggleSidebar={toggleSidebar} />

	<!-- Body -->
	<div class="flex flex-1 overflow-hidden relative">
		<!-- Sidebar -->
		<Sidebar open={sidebarOpen} {usedBytes} onFileUpload={handleSidebarUpload} />

		<!-- Main content -->
		<main
			class="flex-1 flex flex-col overflow-auto transition-all duration-200"
			style="margin-left: {sidebarOpen ? '16rem' : '4rem'};"
		>
			{#if loadError}
				<div
					class="mx-4 mt-3 rounded-lg border px-4 py-3 text-sm"
					style="background: hsl(var(--destructive) / 0.1); border-color: hsl(var(--destructive) / 0.3); color: hsl(var(--destructive));"
				>
					{loadError} — <button class="underline" onclick={fetchFiles}>Retry</button>
				</div>
			{/if}

			<UploadZone onuploaded={handleUploaded} />
			<FileList {files} />
		</main>
	</div>
</div>

<script lang="ts">
	import { onMount } from 'svelte';
	import { filesStore } from '$lib/stores/files.js';
	import { getFiles } from '$lib/api.js';
	import { startUploads } from '$lib/stores/uploads.svelte.js';
	import Header from '$lib/components/Header.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import FileList from '$lib/components/FileList.svelte';
	import UploadPanel from '$lib/components/UploadPanel.svelte';

	// Open on desktop, closed on phones (set in onMount, where the width is known).
	let sidebarOpen = $state(true);
	let loadError = $state('');
	const usedBytes = $derived($filesStore.reduce((sum, file) => sum + (file.size ?? 0), 0));

	async function fetchFiles() {
		try {
			loadError = '';
			filesStore.set(await getFiles());
		} catch (e) {
			loadError = e instanceof Error ? e.message : 'Failed to load files';
		}
	}

	const upload = (files: File[]) => startUploads(files, fetchFiles);

	onMount(() => {
		sidebarOpen = window.matchMedia('(min-width: 768px)').matches;
		fetchFiles();
	});
</script>

<svelte:head>
	<title>My Drive · Locci Drive</title>
</svelte:head>

<div class="flex h-dvh flex-col overflow-hidden bg-background">
	<Header onToggleSidebar={() => (sidebarOpen = !sidebarOpen)} />

	<div class="relative flex flex-1 overflow-hidden">
		<Sidebar open={sidebarOpen} {usedBytes} onFileUpload={upload} onClose={() => (sidebarOpen = false)} />

		<main class="flex flex-1 flex-col overflow-hidden transition-all duration-200 {sidebarOpen ? 'md:ml-64' : 'md:ml-16'}">
			{#if loadError}
				<div class="mx-4 mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
					{loadError}. <button class="underline" onclick={fetchFiles}>Retry</button>
				</div>
			{/if}
			<FileList files={$filesStore} onDropFiles={upload} />
		</main>
	</div>

	<UploadPanel />
</div>

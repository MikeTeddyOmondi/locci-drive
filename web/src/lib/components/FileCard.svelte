<script lang="ts">
	import ContextMenu from './ContextMenu.svelte';
	import FileIcon from './FileIcon.svelte';
	import { generateDownloadUrl } from '$lib/api.js';
	import { formatFileSize, formatDate } from '$lib/utils.js';
	import type { FileObj } from '$lib/stores/files.js';
	import { prefs } from '$lib/stores/prefs.svelte.js';

	let { file }: { file: FileObj } = $props();

	const isImage = $derived(/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(file.name));
	let thumb = $state<string | null>(null);
	let thumbFailed = $state(false);

	// shortcut: the thumbnail is the full image (files are capped at 15 MB); add resized previews if folders get big.
	$effect(() => {
		if (!isImage || !prefs.thumbnails) return;
		let stale = false;
		generateDownloadUrl(file.name)
			.then((url) => !stale && (thumb = url))
			.catch(() => (thumbFailed = true));
		return () => (stale = true);
	});
</script>

<article class="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
	<div class="flex items-center gap-2 py-1.5 pl-3 pr-1">
		<FileIcon name={file.name} class="size-4 shrink-0" />
		<h3 class="min-w-0 flex-1 truncate text-sm font-medium" title={file.name}>{file.name}</h3>
		<ContextMenu {file} />
	</div>
	<div class="mx-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-muted">
		{#if prefs.thumbnails && thumb && !thumbFailed}
			<img src={thumb} alt="" loading="lazy" class="size-full object-cover" onerror={() => (thumbFailed = true)} />
		{:else}
			<FileIcon name={file.name} class="size-14 opacity-80" />
		{/if}
	</div>
	<p class="px-3 py-2 text-xs text-muted-foreground">
		{[formatFileSize(file.size), file.lastModified && formatDate(file.lastModified)].filter(Boolean).join(' · ')}
	</p>
</article>

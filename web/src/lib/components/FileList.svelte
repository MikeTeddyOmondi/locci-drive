<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import List from '@lucide/svelte/icons/list';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import CloudUpload from '@lucide/svelte/icons/cloud-upload';
	import FileRow from './FileRow.svelte';
	import FileCard from './FileCard.svelte';
	import { browser } from '$app/environment';
	import type { FileObj } from '$lib/stores/files.js';

	let { files, onDropFiles }: { files: FileObj[]; onDropFiles: (files: File[]) => void } = $props();

	const VIEW_KEY = 'locci-drive-view';
	let viewMode = $state<'list' | 'grid'>(browser && localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'list');
	$effect(() => localStorage.setItem(VIEW_KEY, viewMode));

	// dragenter/dragleave also fire for every child crossed, so count them.
	let depth = $state(0);
	const dragging = $derived(depth > 0);
	const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false;

	function onDragEnter(e: DragEvent) {
		if (!hasFiles(e)) return;
		e.preventDefault();
		depth++;
	}
	function onDragOver(e: DragEvent) {
		if (!hasFiles(e)) return;
		e.preventDefault(); // allows the drop
		e.dataTransfer!.dropEffect = 'copy';
	}
	function onDragLeave(e: DragEvent) {
		if (hasFiles(e)) depth = Math.max(0, depth - 1);
	}
	function onDrop(e: DragEvent) {
		if (!hasFiles(e)) return;
		e.preventDefault();
		depth = 0;
		const dropped = Array.from(e.dataTransfer?.files ?? []);
		if (dropped.length > 0) onDropFiles(dropped);
	}
</script>

{#snippet empty()}
	<div class="py-16 text-center">
		<CloudUpload class="mx-auto mb-3 size-12 text-muted-foreground/60" aria-hidden="true" />
		<p class="text-sm font-medium">Drop files here</p>
		<p class="mt-1 text-xs text-muted-foreground">or use the New button. Up to 15 MB each.</p>
	</div>
{/snippet}

<section
	class="relative flex-1 overflow-auto p-4 sm:p-6"
	aria-label="My Drive files"
	ondragenter={onDragEnter}
	ondragover={onDragOver}
	ondragleave={onDragLeave}
	ondrop={onDrop}
>
	<div class="mb-4 flex items-center justify-between">
		<h2 class="text-xl font-semibold tracking-tight">My Drive</h2>
		<div class="flex gap-0.5 rounded-full border bg-card p-0.5">
			<Button
				variant={viewMode === 'list' ? 'secondary' : 'ghost'}
				size="icon"
				class="size-8 rounded-full"
				onclick={() => (viewMode = 'list')}
				aria-label="List view"
				aria-pressed={viewMode === 'list'}
			>
				<List class="size-4" />
			</Button>
			<Button
				variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
				size="icon"
				class="size-8 rounded-full"
				onclick={() => (viewMode = 'grid')}
				aria-label="Grid view"
				aria-pressed={viewMode === 'grid'}
			>
				<LayoutGrid class="size-4" />
			</Button>
		</div>
	</div>

	{#if viewMode === 'list'}
		<div class="overflow-hidden rounded-xl border bg-card">
			<table class="w-full table-fixed">
				<thead class="border-b">
					<tr class="text-left text-xs font-medium text-muted-foreground">
						<th class="py-3 pl-4">Name</th>
						<th class="hidden w-28 px-3 py-3 sm:table-cell">Size</th>
						<th class="hidden w-44 px-3 py-3 md:table-cell">Modified</th>
						<th class="w-14 py-3 pr-2"><span class="sr-only">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					{#each files as file (file.name)}
						<FileRow {file} />
					{:else}
						<tr>
							<td colspan="4">{@render empty()}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if files.length > 0}
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] sm:gap-4">
			{#each files as file (file.name)}
				<FileCard {file} />
			{/each}
		</div>
	{:else}
		{@render empty()}
	{/if}

	{#if dragging}
		<div
			class="pointer-events-none absolute inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-primary/10 backdrop-blur-[1px]"
		>
			<CloudUpload class="size-12 text-primary" aria-hidden="true" />
			<p class="rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground shadow">
				Drop files to upload to My Drive
			</p>
		</div>
	{/if}
</section>

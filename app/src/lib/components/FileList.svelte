<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import FileRow from './FileRow.svelte';
	import type { FileObj } from '$lib/stores/files.js';

	let { files }: { files: FileObj[] } = $props();

	let viewMode = $state<'list' | 'grid'>('list');
</script>

<div class="flex-1 overflow-auto p-4">
	<!-- Toolbar -->
	<div class="mb-4 flex items-center justify-between">
		<h2 class="text-lg font-semibold">My Drive</h2>
		<div class="flex gap-1">
			<Button
				variant={viewMode === 'list' ? 'secondary' : 'ghost'}
				size="icon"
				onclick={() => (viewMode = 'list')}
				aria-label="List view"
			>
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<line x1="8" y1="6" x2="21" y2="6"></line>
					<line x1="8" y1="12" x2="21" y2="12"></line>
					<line x1="8" y1="18" x2="21" y2="18"></line>
					<line x1="3" y1="6" x2="3.01" y2="6"></line>
					<line x1="3" y1="12" x2="3.01" y2="12"></line>
					<line x1="3" y1="18" x2="3.01" y2="18"></line>
				</svg>
			</Button>
			<Button
				variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
				size="icon"
				onclick={() => (viewMode = 'grid')}
				aria-label="Grid view"
			>
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect x="3" y="3" width="7" height="7"></rect>
					<rect x="14" y="3" width="7" height="7"></rect>
					<rect x="14" y="14" width="7" height="7"></rect>
					<rect x="3" y="14" width="7" height="7"></rect>
				</svg>
			</Button>
		</div>
	</div>

	{#if viewMode === 'list'}
		<div class="rounded-lg border overflow-hidden" style="border-color: hsl(var(--border));">
			<table class="w-full">
				<thead style="background: hsl(var(--muted));">
					<tr>
						<th class="py-2 pl-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Name</th>
						<th class="py-2 px-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Size</th>
						<th class="py-2 px-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Modified</th>
						<th class="py-2 pr-4 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#if files.length === 0}
						<tr>
							<td colspan="4" class="py-12 text-center text-muted-foreground text-sm">
								No files found. Upload something to get started.
							</td>
						</tr>
					{:else}
						{#each files as file (file.name)}
							<FileRow {file} />
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="flex items-center justify-center h-40 text-muted-foreground text-sm rounded-lg border" style="border-color: hsl(var(--border));">
			Grid view coming soon
		</div>
	{/if}
</div>

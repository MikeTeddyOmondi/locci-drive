<script lang="ts">
	import ContextMenu from './ContextMenu.svelte';
	import FileIcon from './FileIcon.svelte';
	import { formatFileSize, formatDate } from '$lib/utils.js';
	import type { FileObj } from '$lib/stores/files.js';

	let { file }: { file: FileObj } = $props();
</script>

<tr class="border-b transition-colors last:border-b-0 hover:bg-muted">
	<td class="py-2.5 pl-4">
		<div class="flex min-w-0 items-center gap-3">
			<FileIcon name={file.name} class="size-5 shrink-0" />
			<span class="truncate text-sm font-medium" title={file.name}>{file.name}</span>
		</div>
	</td>
	<td class="hidden whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground sm:table-cell">
		{formatFileSize(file.size)}
	</td>
	<td class="hidden whitespace-nowrap px-3 py-2.5 text-sm text-muted-foreground md:table-cell">
		{formatDate(file.lastModified)}
	</td>
	<td class="py-2.5 pr-2 text-right">
		<ContextMenu {file} />
	</td>
</tr>

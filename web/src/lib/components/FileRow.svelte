<script lang="ts">
	import ContextMenu from './ContextMenu.svelte';
	import { formatFileSize, formatDate } from '$lib/utils.js';
	import type { FileObj } from '$lib/stores/files.js';

	let { file }: { file: FileObj } = $props();

	function getFileIcon(name: string): string {
		const ext = name.split('.').pop()?.toLowerCase() ?? '';
		if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) return '🖼️';
		if (['mp4', 'avi', 'mov', 'mkv'].includes(ext)) return '🎬';
		if (['mp3', 'wav', 'ogg', 'flac'].includes(ext)) return '🎵';
		if (['pdf'].includes(ext)) return '📄';
		if (['doc', 'docx'].includes(ext)) return '📝';
		if (['xls', 'xlsx'].includes(ext)) return '📊';
		if (['zip', 'tar', 'gz', 'rar'].includes(ext)) return '🗜️';
		if (['js', 'ts', 'py', 'rb', 'go', 'rs'].includes(ext)) return '💻';
		return '📁';
	}
</script>

<tr class="border-b transition-colors hover:bg-muted/40" style="border-color: hsl(var(--border));">
	<td class="py-2 pl-4">
		<div class="flex items-center gap-2">
			<span class="text-lg">{getFileIcon(file.name)}</span>
			<span class="truncate max-w-[200px] text-sm font-medium">{file.name}</span>
		</div>
	</td>
	<td class="py-2 px-3 text-sm text-muted-foreground whitespace-nowrap">
		{formatFileSize(file.size)}
	</td>
	<td class="py-2 px-3 text-sm text-muted-foreground whitespace-nowrap">
		{formatDate(file.lastModified)}
	</td>
	<td class="py-2 pr-4 text-right">
		<ContextMenu {file} />
	</td>
</tr>

<script lang="ts">
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import Download from '@lucide/svelte/icons/download';
	import Share2 from '@lucide/svelte/icons/share-2';
	import Copy from '@lucide/svelte/icons/copy';
	import Star from '@lucide/svelte/icons/star';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { deleteFile, generateDownloadUrl } from '$lib/api.js';
	import { filesStore, type FileObj } from '$lib/stores/files.js';
	import { prefs } from '$lib/stores/prefs.svelte.js';

	let { file }: { file: FileObj } = $props();

	async function handleDownload() {
		try {
			const url = await generateDownloadUrl(file.name);
			const a = document.createElement('a');
			a.href = url;
			a.download = file.name;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
		} catch (e) {
			console.error('Download failed', e);
		}
	}

	async function handleRemove() {
		if (prefs.confirmDelete && !confirm(`Remove ${file.name}?`)) return;
		try {
			await deleteFile(file.name);
			filesStore.update((files) => files.filter((f) => f.name !== file.name));
		} catch (e) {
			console.error('Remove failed', e);
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="ghost" size="icon" class="size-8 rounded-full" aria-label="Actions for {file.name}" {...props}>
				<EllipsisVertical class="size-4" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-48">
		<DropdownMenu.Item onclick={handleDownload}><Download class="mr-2 size-4" /> Download</DropdownMenu.Item>
		<DropdownMenu.Item disabled><Share2 class="mr-2 size-4" /> Share</DropdownMenu.Item>
		<DropdownMenu.Item disabled><Copy class="mr-2 size-4" /> Make a copy</DropdownMenu.Item>
		<DropdownMenu.Item disabled><Star class="mr-2 size-4" /> Add to starred</DropdownMenu.Item>
		<DropdownMenu.Item disabled><Pencil class="mr-2 size-4" /> Rename</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item class="text-destructive focus:text-destructive" onclick={handleRemove}>
			<Trash2 class="mr-2 size-4" /> Remove
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

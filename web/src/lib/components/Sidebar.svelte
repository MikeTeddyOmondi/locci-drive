<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import Plus from '@lucide/svelte/icons/plus';
	import FileUp from '@lucide/svelte/icons/file-up';
	import FolderUp from '@lucide/svelte/icons/folder-up';
	import FolderPlus from '@lucide/svelte/icons/folder-plus';
	import FilePlus from '@lucide/svelte/icons/file-plus';
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Users from '@lucide/svelte/icons/users';
	import Clock from '@lucide/svelte/icons/clock';
	import Star from '@lucide/svelte/icons/star';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { formatFileSize } from '$lib/utils.js';

	interface Props {
		open: boolean;
		usedBytes: number;
		onFileUpload: (files: File[]) => void;
		onClose: () => void;
	}

	let { open, usedBytes, onFileUpload, onClose }: Props = $props();

	const TOTAL_BYTES = 5 * 1024 * 1024 * 1024; // 5GB
	let fileInputRef = $state<HTMLInputElement | null>(null);

	const usedPercent = $derived(Math.min((usedBytes / TOTAL_BYTES) * 100, 100));

	// Only My Drive exists; the rest are placeholders for the demo.
	const navLinks = [
		{ icon: HardDrive, label: 'My Drive', active: true },
		{ icon: Monitor, label: 'Computers', active: false },
		{ icon: Users, label: 'Shared with me', active: false },
		{ icon: Clock, label: 'Recent', active: false },
		{ icon: Star, label: 'Starred', active: false },
		{ icon: Trash2, label: 'Trash', active: false }
	];

	function handleFileInputChange(e: Event) {
		const input = e.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (files.length > 0) onFileUpload(files);
		input.value = '';
	}
</script>

<!-- Phone: the open sidebar floats over the page; tap outside to close. -->
{#if open}
	<button class="fixed inset-0 top-14 z-30 bg-black/40 md:hidden" aria-label="Close menu" onclick={onClose}></button>
{/if}

<aside
	class="fixed bottom-0 left-0 top-14 z-30 flex flex-col overflow-hidden border-r bg-sidebar transition-all duration-200
		{open ? 'w-64 translate-x-0' : 'w-64 -translate-x-full md:w-16 md:translate-x-0'}"
>
	<input bind:this={fileInputRef} type="file" multiple class="hidden" onchange={handleFileInputChange} />

	<!-- New -->
	<div class="px-3 pb-2 pt-3">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						size={open ? 'lg' : 'icon-lg'}
						class="shadow-sm {open ? 'w-full justify-start' : 'mx-auto flex'}"
						aria-label="New"
						{...props}
					>
						<Plus class="size-4" />
						{#if open}New{/if}
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content class="w-(--bits-dropdown-menu-anchor-width) min-w-52" align="start">
				<DropdownMenu.Item onclick={() => fileInputRef?.click()}>
					<FileUp class="mr-2 size-4" /> File upload
				</DropdownMenu.Item>
				<DropdownMenu.Item disabled>
					<FolderUp class="mr-2 size-4" /> Folder upload
				</DropdownMenu.Item>
				<DropdownMenu.Separator />
				<DropdownMenu.Item disabled>
					<FolderPlus class="mr-2 size-4" /> New folder
				</DropdownMenu.Item>
				<DropdownMenu.Item disabled>
					<FilePlus class="mr-2 size-4" /> New document
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>

	<nav class="flex-1 overflow-y-auto px-3 py-1">
		{#each navLinks as link (link.label)}
			<button
				class="mb-0.5 flex h-9 w-full items-center gap-3 rounded-full text-sm transition-colors
					{open ? 'px-4' : 'justify-center px-0'}
					{link.active ? 'bg-primary/15 font-semibold text-primary' : 'text-foreground hover:bg-sidebar-hover'}"
				title={open ? undefined : link.label}
				aria-current={link.active ? 'page' : undefined}
			>
				<link.icon class="size-[18px] shrink-0" />
				{#if open}<span class="truncate">{link.label}</span>{/if}
			</button>
		{/each}
	</nav>

	{#if open}
		<div class="border-t p-4">
			<Progress value={usedPercent} class="h-1.5 bg-border" />
			<p class="mt-2 text-xs text-muted-foreground">{formatFileSize(usedBytes)} of 5 GB used</p>
		</div>
	{/if}
</aside>

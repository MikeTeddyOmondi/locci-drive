<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import { formatFileSize } from '$lib/utils.js';

	interface Props {
		open: boolean;
		usedBytes: number;
		onFileUpload: (files: File[]) => void;
	}

	let { open, usedBytes, onFileUpload }: Props = $props();

	const TOTAL_BYTES = 5 * 1024 * 1024 * 1024; // 5GB
	let fileInputRef = $state<HTMLInputElement | null>(null);

	const usedPercent = $derived(Math.min((usedBytes / TOTAL_BYTES) * 100, 100));
	const usedDisplay = $derived(formatFileSize(usedBytes));

	const navLinks = [
		{ icon: '🖥️', label: 'My Drive', active: true },
		{ icon: '💻', label: 'Computers', active: false },
		{ icon: '👥', label: 'Shared with me', active: false },
		{ icon: '🕐', label: 'Recent', active: false },
		{ icon: '⭐', label: 'Starred', active: false },
		{ icon: '🗑️', label: 'Trash', active: false }
	];

	function handleFileInputChange(e: Event) {
		const input = e.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (files.length > 0) onFileUpload(files);
		input.value = '';
	}
</script>

<!-- Mobile overlay backdrop -->
{#if open}
	<div
		class="fixed inset-0 z-30 bg-black/40 md:hidden"
		role="button"
		tabindex="-1"
		aria-label="Close sidebar"
		onclick={() => {}}
		onkeydown={() => {}}
	></div>
{/if}

<aside
	class="fixed left-0 top-14 bottom-0 z-30 flex flex-col border-r transition-all duration-200 overflow-hidden"
	style="
		background: hsl(var(--sidebar-bg, var(--background)));
		border-color: hsl(var(--border));
		width: {open ? '16rem' : '4rem'};
		transform: {open ? 'translateX(0)' : ''};
	"
>
	<!-- Hidden file input for upload -->
	<input
		bind:this={fileInputRef}
		type="file"
		multiple
		class="hidden"
		onchange={handleFileInputChange}
	/>

	<!-- New button -->
	<div class="p-2 pt-3">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						variant="outline"
						class="w-full shadow-sm {open ? 'justify-start gap-2' : 'justify-center px-0'}"
						{...props}
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<circle cx="12" cy="12" r="10"></circle>
							<line x1="12" y1="8" x2="12" y2="16"></line>
							<line x1="8" y1="12" x2="16" y2="12"></line>
						</svg>
						{#if open}
							<span>New</span>
						{/if}
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content>
				<DropdownMenu.Item onclick={() => fileInputRef?.click()}>
					<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2">
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
						<polyline points="17 8 12 3 7 8"></polyline>
						<line x1="12" y1="3" x2="12" y2="15"></line>
					</svg>
					File upload
				</DropdownMenu.Item>
				<DropdownMenu.Item>
					<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2">
						<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
						<polyline points="17 8 12 3 7 8"></polyline>
					</svg>
					Folder upload
				</DropdownMenu.Item>
				<DropdownMenu.Separator />
				<DropdownMenu.Item>
					<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2">
						<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
					</svg>
					New folder
				</DropdownMenu.Item>
				<DropdownMenu.Item>
					<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-2">
						<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
						<polyline points="14 2 14 8 20 8"></polyline>
					</svg>
					New document
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>

	<!-- Nav Links -->
	<nav class="flex-1 overflow-y-auto py-2 px-2">
		{#each navLinks as link}
			<button
				class="flex w-full items-center text-sm transition-colors mb-0.5
					{open ? 'gap-3 rounded-lg px-2 py-2' : 'justify-center rounded-lg py-1.5'}"
				class:font-medium={link.active}
				style="
					background: {open && link.active ? 'hsl(var(--primary) / 0.1)' : 'transparent'};
					color: {link.active ? 'hsl(var(--primary))' : 'hsl(var(--foreground))'};
				"
				onmouseenter={(e) => { if (!link.active) (e.currentTarget as HTMLElement).style.background = 'hsl(var(--muted))'; }}
				onmouseleave={(e) => { (e.currentTarget as HTMLElement).style.background = (open && link.active) ? 'hsl(var(--primary) / 0.1)' : 'transparent'; }}
			>
				{#if open}
					<span class="text-base shrink-0">{link.icon}</span>
					<span class="truncate">{link.label}</span>
				{:else}
					<span
						class="flex items-center justify-center w-9 h-9 rounded-lg text-base transition-colors"
						style="background: {link.active ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--muted))'}"
					>{link.icon}</span>
				{/if}
			</button>
		{/each}
	</nav>

	<!-- Storage info (only when expanded) -->
	{#if open}
		<div class="p-4 border-t" style="border-color: hsl(var(--border));">
			<p class="text-xs text-muted-foreground mb-2">
				{usedDisplay} of 5GB used
			</p>
			<Progress value={usedPercent} class="h-1.5" />
			<p class="text-xs text-muted-foreground mt-2">
				{(5 - usedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB free
			</p>
		</div>
	{/if}
</aside>

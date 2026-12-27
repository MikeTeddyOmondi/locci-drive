<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';
	import Check from '@lucide/svelte/icons/check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import FileIcon from './FileIcon.svelte';
	import { uploads, clearFinished } from '$lib/stores/uploads.svelte.js';
	import { formatFileSize } from '$lib/utils.js';

	let collapsed = $state(false);

	const active = $derived(uploads.filter((u) => u.status === 'uploading' || u.status === 'processing').length);
	const failed = $derived(uploads.filter((u) => u.status === 'error').length);
	const title = $derived(
		active > 0
			? `Uploading ${active} item${active === 1 ? '' : 's'}`
			: failed > 0
				? `${uploads.length - failed} uploaded, ${failed} failed`
				: `${uploads.length} upload${uploads.length === 1 ? '' : 's'} complete`
	);

	// A ring for the in-flight PUT: circumference of r=9 is about 56.5.
	const RING = 2 * Math.PI * 9;
</script>

{#if uploads.length > 0}
	<section
		class="fixed bottom-0 right-0 z-50 w-full overflow-hidden border bg-card shadow-2xl sm:bottom-4 sm:right-4 sm:w-[22rem] sm:rounded-xl"
		aria-label="Uploads"
		aria-live="polite"
	>
		<header class="flex items-center gap-2 bg-secondary px-4 py-3">
			<h2 class="flex-1 truncate text-sm font-semibold">{title}</h2>
			<button
				class="rounded-full p-1.5 hover:bg-sidebar-hover"
				onclick={() => (collapsed = !collapsed)}
				aria-label={collapsed ? 'Expand uploads' : 'Collapse uploads'}
				aria-expanded={!collapsed}
			>
				<ChevronDown class="size-4 transition-transform {collapsed ? 'rotate-180' : ''}" />
			</button>
			<button
				class="rounded-full p-1.5 hover:bg-sidebar-hover disabled:opacity-40"
				onclick={clearFinished}
				disabled={active > 0}
				title={active > 0 ? 'Wait for uploads to finish' : 'Close'}
				aria-label="Close uploads"
			>
				<X class="size-4" />
			</button>
		</header>

		{#if !collapsed}
			<ul class="max-h-72 overflow-y-auto py-1">
				{#each uploads as u (u.id)}
					<li class="flex items-center gap-3 px-4 py-2">
						<FileIcon name={u.name} class="size-5 shrink-0" />
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm" title={u.name}>{u.name}</p>
							<p class="text-xs text-muted-foreground">
								{#if u.status === 'uploading'}
									{Math.round(u.progress * 100)}% of {formatFileSize(u.size)}
								{:else if u.status === 'processing'}
									Finishing up
								{:else if u.status === 'done'}
									{formatFileSize(u.size)}
								{:else}
									<span class="text-destructive">{u.error}</span>
								{/if}
							</p>
						</div>
						{#if u.status === 'uploading'}
							<svg class="size-6 shrink-0 -rotate-90" viewBox="0 0 24 24" role="progressbar" aria-valuenow={Math.round(u.progress * 100)} aria-valuemin="0" aria-valuemax="100" aria-label="Upload progress">
								<circle cx="12" cy="12" r="9" fill="none" stroke-width="3" class="stroke-muted" />
								<circle
									cx="12" cy="12" r="9" fill="none" stroke-width="3" stroke-linecap="round"
									class="stroke-primary transition-[stroke-dashoffset] duration-200"
									stroke-dasharray={RING}
									stroke-dashoffset={RING * (1 - u.progress)}
								/>
							</svg>
						{:else if u.status === 'processing'}
							<LoaderCircle class="size-5 shrink-0 animate-spin text-primary" aria-label="Finishing" />
						{:else if u.status === 'done'}
							<span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white" role="img" aria-label="Uploaded">
								<Check class="size-3.5" strokeWidth={3} />
							</span>
						{:else}
							<CircleX class="size-5 shrink-0 text-destructive" aria-label="Failed" />
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}

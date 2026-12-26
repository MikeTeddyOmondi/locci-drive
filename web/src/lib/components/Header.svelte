<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { currentUser, signOut } from '$lib/api.js';
	import SettingsDialog from './SettingsDialog.svelte';

	let { onToggleSidebar }: { onToggleSidebar: () => void } = $props();

	let settingsOpen = $state(false);
	let email = $state('');

	onMount(async () => {
		email = (await currentUser()) ?? '';
	});

	async function handleSignOut() {
		await signOut();
		await goto('/');
	}
</script>

<header
	class="sticky top-0 z-40 flex h-14 items-center gap-3 border-b px-4"
	style="background: hsl(var(--background)); border-color: hsl(var(--border));"
>
	<!-- Hamburger -->
	<Button variant="ghost" size="icon" onclick={onToggleSidebar} aria-label="Toggle sidebar">
		<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
			<line x1="4" y1="12" x2="20" y2="12"></line>
			<line x1="4" y1="6" x2="20" y2="6"></line>
			<line x1="4" y1="18" x2="20" y2="18"></line>
		</svg>
	</Button>

	<!-- Logo -->
	<a href="/drive" class="flex shrink-0 items-center gap-1 text-lg font-semibold no-underline">
		<span style="color: hsl(var(--primary));">Locci</span>
		<span style="color: hsl(var(--foreground));">Drive</span>
	</a>

	<!-- Search -->
	<div class="flex-1 max-w-md mx-auto">
		<Input placeholder="Search in Drive..." class="w-full" />
	</div>

	<!-- Settings -->
	<Button variant="ghost" size="icon" onclick={() => (settingsOpen = true)} aria-label="Settings">
		<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
			<circle cx="12" cy="12" r="3"></circle>
			<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
		</svg>
	</Button>

	<!-- Account -->
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button variant="ghost" size="icon" aria-label="Account" {...props}>
					<div
						class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
						style="background: hsl(var(--primary));"
					>
						{email ? email[0].toUpperCase() : 'U'}
					</div>
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="max-w-64">
			<DropdownMenu.Label class="break-all font-normal text-muted-foreground">{email}</DropdownMenu.Label>
			<DropdownMenu.Separator />
			<DropdownMenu.Item onclick={handleSignOut}>Sign out</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</header>

<SettingsDialog bind:open={settingsOpen} />

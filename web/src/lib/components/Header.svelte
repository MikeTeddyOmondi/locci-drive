<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { currentUser, signOut } from '$lib/api.js';
	import SettingsDialog from './SettingsDialog.svelte';
	import Menu from '@lucide/svelte/icons/menu';
	import Settings from '@lucide/svelte/icons/settings';
	import Search from '@lucide/svelte/icons/search';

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

<header class="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background px-2 sm:gap-3 sm:px-4">
	<!-- Hamburger -->
	<Button variant="ghost" size="icon" onclick={onToggleSidebar} aria-label="Toggle sidebar">
		<Menu class="size-5" />
	</Button>

	<!-- Logo -->
	<a href="/drive" class="flex shrink-0 items-center gap-1 text-lg font-semibold no-underline">
		<span style="color: hsl(var(--primary));">Locci</span>
		<span style="color: hsl(var(--foreground));">Drive</span>
	</a>

	<!-- Search -->
	<div class="relative mx-auto hidden max-w-xl flex-1 sm:block">
		<Search class="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
		<Input placeholder="Search in Drive" class="h-10 w-full rounded-full border-transparent bg-secondary pl-11" />
	</div>
	<div class="flex-1 sm:hidden"></div>

	<!-- Settings -->
	<Button variant="ghost" size="icon" onclick={() => (settingsOpen = true)} aria-label="Settings">
		<Settings class="size-5" />
	</Button>

	<!-- Account -->
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button variant="ghost" size="icon" aria-label="Account" {...props}>
					<div
						class="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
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

<SettingsDialog bind:open={settingsOpen} {email} />

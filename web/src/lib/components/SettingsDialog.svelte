<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Progress } from '$lib/components/ui/progress/index.js';
	import Check from '@lucide/svelte/icons/check';
	import { themeStore, type Theme } from '$lib/stores/theme.js';
	import { filesStore } from '$lib/stores/files.js';
	import { prefs, savePrefs } from '$lib/stores/prefs.svelte.js';
	import { formatFileSize } from '$lib/utils.js';

	let { open = $bindable(false), email }: { open: boolean; email: string } = $props();

	const TOTAL_BYTES = 5 * 1024 * 1024 * 1024; // matches the sidebar meter
	const usedBytes = $derived($filesStore.reduce((sum, f) => sum + (f.size ?? 0), 0));

	// Swatches are the palettes' own colours (bg, sidebar, primary, text), so each card previews its theme.
	const themes: { value: Theme; label: string; colors: [string, string, string, string] }[] = [
		{ value: 'gruvbox-light', label: 'Gruvbox Light', colors: ['#f9f5d7', '#f2e5bc', '#af3a03', '#3c3836'] },
		{ value: 'gruvbox-dark', label: 'Gruvbox Dark', colors: ['#282828', '#1d2021', '#fe8019', '#ebdbb2'] },
		{ value: 'classic', label: 'Classic', colors: ['#ffffff', '#fafafa', '#2563eb', '#020817'] }
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Settings</Dialog.Title>
			<Dialog.Description>Your account and how Locci Drive looks on this device.</Dialog.Description>
		</Dialog.Header>

		<section class="grid gap-3">
			<h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Account</h3>
			<div class="grid gap-3 rounded-xl border bg-card p-4">
				<div class="flex items-center gap-3">
					<div class="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
						{email ? email[0].toUpperCase() : '?'}
					</div>
					<div class="min-w-0">
						<p class="text-xs text-muted-foreground">Signed in as</p>
						<p class="break-all text-sm font-medium">{email || 'Loading...'}</p>
					</div>
				</div>
				<div>
					<div class="mb-1.5 flex justify-between text-xs text-muted-foreground">
						<span>Storage</span>
						<span>{formatFileSize(usedBytes)} of 5 GB · {$filesStore.length} file{$filesStore.length === 1 ? '' : 's'}</span>
					</div>
					<Progress value={Math.min((usedBytes / TOTAL_BYTES) * 100, 100)} class="h-1.5 bg-border" />
				</div>
			</div>
		</section>

		<section class="grid gap-3">
			<h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Theme</h3>
			<div class="grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label="Theme">
				{#each themes as t (t.value)}
					<button
						role="radio"
						aria-checked={$themeStore === t.value}
						class="group rounded-xl border-2 p-1.5 text-left transition-colors {$themeStore === t.value ? 'border-primary' : 'border-transparent hover:border-border'}"
						onclick={() => themeStore.set(t.value)}
					>
						<div class="relative flex h-14 overflow-hidden rounded-lg border" style="background: {t.colors[0]}; border-color: {t.colors[1]}">
							<div class="w-1/4" style="background: {t.colors[1]}"></div>
							<div class="flex-1 space-y-1.5 p-2">
								<div class="h-1.5 w-3/4 rounded-full" style="background: {t.colors[3]}; opacity: .7"></div>
								<div class="h-1.5 w-1/2 rounded-full" style="background: {t.colors[3]}; opacity: .35"></div>
								<div class="h-2.5 w-8 rounded-full" style="background: {t.colors[2]}"></div>
							</div>
							{#if $themeStore === t.value}
								<span class="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
									<Check class="size-3" />
								</span>
							{/if}
						</div>
						<p class="mt-1.5 truncate px-0.5 text-xs font-medium">{t.label}</p>
					</button>
				{/each}
			</div>
		</section>

		<section class="grid gap-3">
			<h3 class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preferences</h3>
			<div class="divide-y rounded-xl border bg-card">
				<div class="flex items-center justify-between gap-4 p-4">
					<div>
						<Label for="pref-confirm">Confirm before removing</Label>
						<p class="mt-0.5 text-xs text-muted-foreground">Ask before a file is deleted. Removal cannot be undone.</p>
					</div>
					<Switch id="pref-confirm" bind:checked={prefs.confirmDelete} onCheckedChange={savePrefs} />
				</div>
				<div class="flex items-center justify-between gap-4 p-4">
					<div>
						<Label for="pref-thumbs">Image previews in grid view</Label>
						<p class="mt-0.5 text-xs text-muted-foreground">Load pictures as thumbnails. Off saves data.</p>
					</div>
					<Switch id="pref-thumbs" bind:checked={prefs.thumbnails} onCheckedChange={savePrefs} />
				</div>
			</div>
		</section>

		<Dialog.Footer>
			<Button onclick={() => (open = false)}>Done</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

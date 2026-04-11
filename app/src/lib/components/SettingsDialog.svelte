<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import * as Select from '$lib/components/ui/select/index.js';
	import { themeStore, type Theme } from '$lib/stores/theme.js';

	let { open = $bindable(false) }: { open: boolean } = $props();

	let selectedTheme = $state<Theme>('default');
	let language = $state('en');
	let emailNotifications = $state(false);
	let pushNotifications = $state(false);
	let displayName = $state('');
	let emailAddress = $state('');

	themeStore.subscribe((t) => {
		selectedTheme = t;
	});

	function handleSave() {
		themeStore.set(selectedTheme);
		open = false;
	}

	function handleCancel() {
		open = false;
	}

	const themeOptions: { value: Theme; label: string }[] = [
		{ value: 'default', label: 'Default' },
		{ value: 'gruvbox-light', label: 'Gruvbox Light' },
		{ value: 'gruvbox-dark', label: 'Gruvbox Dark' }
	];

	const languageOptions = [
		{ value: 'en', label: 'English' },
		{ value: 'es', label: 'Spanish' },
		{ value: 'fr', label: 'French' },
		{ value: 'de', label: 'German' },
		{ value: 'ja', label: 'Japanese' }
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[500px]">
		<Dialog.Header>
			<Dialog.Title>Settings</Dialog.Title>
			<Dialog.Description>Customize your Locci Drive experience.</Dialog.Description>
		</Dialog.Header>

		<div class="grid gap-5 py-4">
			<!-- Theme -->
			<div class="grid gap-2">
				<Label>Theme</Label>
				<Select.Root type="single" bind:value={selectedTheme}>
					<Select.Trigger class="w-full">
						{themeOptions.find((t) => t.value === selectedTheme)?.label ?? 'Select theme'}
					</Select.Trigger>
					<Select.Content>
						{#each themeOptions as opt}
							<Select.Item value={opt.value}>{opt.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Language -->
			<div class="grid gap-2">
				<Label>Language</Label>
				<Select.Root type="single" bind:value={language}>
					<Select.Trigger class="w-full">
						{languageOptions.find((l) => l.value === language)?.label ?? 'Select language'}
					</Select.Trigger>
					<Select.Content>
						{#each languageOptions as opt}
							<Select.Item value={opt.value}>{opt.label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Notifications -->
			<div class="flex items-center justify-between">
				<Label>Email notifications</Label>
				<Switch bind:checked={emailNotifications} />
			</div>
			<div class="flex items-center justify-between">
				<Label>Push notifications</Label>
				<Switch bind:checked={pushNotifications} />
			</div>

			<!-- Profile -->
			<div class="grid gap-2">
				<Label for="displayName">Display Name</Label>
				<Input id="displayName" bind:value={displayName} placeholder="Your name" />
			</div>
			<div class="grid gap-2">
				<Label for="emailAddress">Email Address</Label>
				<Input id="emailAddress" type="email" bind:value={emailAddress} placeholder="you@example.com" />
			</div>
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={handleCancel}>Cancel</Button>
			<Button onclick={handleSave}>Save Changes</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { currentUser, signIn, signUp } from '$lib/api.js';

	let mode = $state<'signin' | 'signup'>('signin');
	let email = $state('');
	let password = $state('');
	let error = $state('');
	let busy = $state(false);

	onMount(async () => {
		if (await currentUser()) goto('/drive');
	});

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		busy = true;
		try {
			await (mode === 'signin' ? signIn : signUp)(email, password);
			await goto('/drive');
		} catch (err) {
			error = err instanceof Error ? err.message : 'Something went wrong';
		} finally {
			busy = false;
		}
	}

	function switchMode() {
		mode = mode === 'signin' ? 'signup' : 'signin';
		error = '';
	}
</script>

<svelte:head>
	<title>Locci Drive: {mode === 'signin' ? 'Sign In' : 'Create Account'}</title>
</svelte:head>

<main class="min-h-screen flex items-center justify-center p-4" style="background: hsl(var(--background));">
	<div class="w-full max-w-sm">
		<!-- Logo -->
		<div class="mb-8 text-center">
			<h1 class="text-3xl font-bold">
				<span style="color: hsl(var(--primary));">Locci</span>
				<span style="color: hsl(var(--foreground));">Drive</span>
			</h1>
			<p class="mt-2 text-sm text-muted-foreground">
				{mode === 'signin' ? 'Sign in to your account' : 'Create an account'}
			</p>
		</div>

		<!-- Form -->
		<form
			onsubmit={handleSubmit}
			class="rounded-xl border p-6 shadow-sm"
			style="background: hsl(var(--card)); border-color: hsl(var(--border));"
		>
			<div class="grid gap-4">
				<div class="grid gap-1.5">
					<Label for="email">Email</Label>
					<Input
						id="email"
						type="email"
						autocomplete="email"
						placeholder="you@example.com"
						bind:value={email}
						required
					/>
				</div>
				<div class="grid gap-1.5">
					<Label for="password">Password</Label>
					<Input
						id="password"
						type="password"
						autocomplete={mode === 'signin' ? 'current-password' : 'new-password'}
						minlength={mode === 'signup' ? 8 : undefined}
						placeholder="••••••••"
						bind:value={password}
						required
					/>
				</div>
				{#if error}
					<p class="text-sm break-words text-destructive" role="alert">{error}</p>
				{/if}
				<Button type="submit" class="w-full mt-2" disabled={busy}>
					{#if busy}Please wait...{:else if mode === 'signin'}Sign In{:else}Create Account{/if}
				</Button>
			</div>
			<p class="mt-4 text-center text-xs text-muted-foreground">
				{mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}
				<button type="button" class="underline" style="color: hsl(var(--primary));" onclick={switchMode}>
					{mode === 'signin' ? 'Get started' : 'Sign in'}
				</button>
			</p>
		</form>
	</div>
</main>

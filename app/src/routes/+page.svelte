<script lang="ts">
	import { goto } from '$app/navigation';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	let email = $state('');
	let password = $state('');

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		goto('/drive');
	}
</script>

<svelte:head>
	<title>Locci Drive — Sign In</title>
</svelte:head>

<main class="min-h-screen flex items-center justify-center p-4" style="background: hsl(var(--background));">
	<div class="w-full max-w-sm">
		<!-- Logo -->
		<div class="mb-8 text-center">
			<h1 class="text-3xl font-bold">
				<span style="color: hsl(var(--primary));">Locci</span>
				<span style="color: hsl(var(--foreground));">Drive</span>
			</h1>
			<p class="mt-2 text-sm text-muted-foreground">Sign in to your account</p>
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
						placeholder="••••••••"
						bind:value={password}
						required
					/>
				</div>
				<Button type="submit" class="w-full mt-2">Sign In</Button>
			</div>
			<p class="mt-4 text-center text-xs text-muted-foreground">
				Don't have an account?
				<a href="/drive" class="underline" style="color: hsl(var(--primary));">Get started</a>
			</p>
		</form>
	</div>
</main>

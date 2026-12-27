<script lang="ts">
	import File from '@lucide/svelte/icons/file';
	import FileText from '@lucide/svelte/icons/file-text';
	import Image from '@lucide/svelte/icons/image';
	import Film from '@lucide/svelte/icons/film';
	import Music from '@lucide/svelte/icons/music';
	import FileSpreadsheet from '@lucide/svelte/icons/file-spreadsheet';
	import FileArchive from '@lucide/svelte/icons/file-archive';
	import FileCode from '@lucide/svelte/icons/file-code';

	let { name, class: className = '' }: { name: string; class?: string } = $props();

	const KINDS = [
		{ ext: ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'avif'], icon: Image, color: 'text-info' },
		{ ext: ['mp4', 'avi', 'mov', 'mkv', 'webm'], icon: Film, color: 'text-destructive' },
		{ ext: ['mp3', 'wav', 'ogg', 'flac', 'm4a'], icon: Music, color: 'text-primary' },
		{ ext: ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf'], icon: FileText, color: 'text-destructive' },
		{ ext: ['xls', 'xlsx', 'csv', 'ods'], icon: FileSpreadsheet, color: 'text-success' },
		{ ext: ['zip', 'tar', 'gz', 'rar', '7z'], icon: FileArchive, color: 'text-muted-foreground' },
		{ ext: ['js', 'ts', 'py', 'rb', 'go', 'rs', 'json', 'html', 'css', 'svelte'], icon: FileCode, color: 'text-info' }
	];

	const kind = $derived.by(() => {
		const ext = name.split('.').pop()?.toLowerCase() ?? '';
		return KINDS.find((k) => k.ext.includes(ext)) ?? { icon: File, color: 'text-muted-foreground' };
	});
</script>

<kind.icon class="{kind.color} {className}" aria-hidden="true" />

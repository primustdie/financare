<script lang="ts">
	import { PHOTO_ACCEPT, PHOTO_TYPES } from '#lib/photo.js';
	import { toast } from '#lib/toast.js';
	import ClipboardPaste from '@lucide/svelte/icons/clipboard-paste';
	import Plus from '@lucide/svelte/icons/plus';

	let {
		onpick,
		disabled = false,
		busy = false,
		limit
	}: {
		onpick: (files: File[]) => void;
		disabled?: boolean;
		busy?: boolean;
		limit: number;
	} = $props();

	let input = $state<HTMLInputElement>();

	const change = (event: Event & { currentTarget: HTMLInputElement }) => {
		const files = Array.from(event.currentTarget.files ?? []);
		event.currentTarget.value = '';
		if (files.length) onpick(files.slice(0, limit));
	};

	const paste = (event: ClipboardEvent) => {
		if (disabled || busy) return;
		const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
			PHOTO_TYPES.includes(file.type)
		);
		if (!files.length) return;
		event.preventDefault();
		onpick(files.slice(0, limit));
	};

	const canRead = typeof navigator !== 'undefined' && !!navigator.clipboard?.read;

	const readClipboard = async () => {
		try {
			const items = await navigator.clipboard.read();
			const files: File[] = [];
			for (const item of items) {
				const type = item.types.find((value) => PHOTO_TYPES.includes(value));
				if (!type) continue;
				const blob = await item.getType(type);
				files.push(new File([blob], `pasted-${Date.now()}-${files.length}`, { type }));
			}
			if (!files.length) {
				toast.error('No image found in the clipboard');
				return;
			}
			onpick(files.slice(0, limit));
		} catch (error) {
			const denied = error instanceof DOMException && error.name === 'NotAllowedError';
			toast.error(
				denied ? 'Allow clipboard access to paste a photo' : 'Could not read the clipboard'
			);
		}
	};
</script>

<svelte:window onpaste={paste} />

<input
	bind:this={input}
	type="file"
	accept={PHOTO_ACCEPT}
	multiple={limit > 1}
	class="hidden"
	onchange={change}
/>
<div class="flex flex-col gap-1">
	<button
		type="button"
		{disabled}
		aria-label="Add photo"
		onclick={() => input?.click()}
		class="flex aspect-square w-full flex-col items-center justify-center gap-1 border border-dashed border-border text-muted-foreground hover:bg-muted disabled:opacity-50"
	>
		<Plus class="size-5" />
		<span class="text-xs">{busy ? 'Working...' : 'Add photo'}</span>
	</button>
	{#if canRead}
		<button
			type="button"
			disabled={disabled || busy}
			aria-label="Paste photo from clipboard"
			onclick={readClipboard}
			class="flex w-full items-center justify-center gap-1 border border-border py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
		>
			<ClipboardPaste class="size-3.5" />
			Paste
		</button>
	{/if}
</div>

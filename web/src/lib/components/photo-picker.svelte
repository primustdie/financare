<script lang="ts">
	import { PHOTO_ACCEPT } from '#lib/photo.js';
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
</script>

<input
	bind:this={input}
	type="file"
	accept={PHOTO_ACCEPT}
	multiple={limit > 1}
	class="hidden"
	onchange={change}
/>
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

<script lang="ts">
	import { slide } from '#lib/motion.js';
	let {
		checked,
		labelledby,
		disabled = false,
		onchange
	}: {
		checked: boolean;
		labelledby: string;
		disabled?: boolean;
		onchange: (checked: boolean) => void;
	} = $props();

	let thumb = $state<HTMLSpanElement>();
	let ready = false;

	$effect(() => {
		const x = checked ? 20 : 0;
		if (!thumb) return;
		slide(thumb, x, ready);
		ready = true;
	});
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	aria-labelledby={labelledby}
	{disabled}
	onclick={() => onchange(!checked)}
	class={[
		'flex h-7 w-12 shrink-0 items-center rounded-none p-1 transition-colors disabled:opacity-50',
		checked ? 'bg-primary' : 'bg-input'
	]}
>
	<span bind:this={thumb} class="size-5 rounded-none bg-background"></span>
</button>

<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/svelte';
	import type { Snippet } from 'svelte';

	let {
		value = $bindable(''),
		label,
		options,
		error,
		allowClear = false,
		trailing,
		footer
	}: {
		value?: string;
		label: string;
		options: { value: string; label: string; icon?: IconSvgElement }[];
		error?: string;
		allowClear?: boolean;
		trailing?: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<Field.Field data-invalid={!!error}>
	<Field.Title>{label}</Field.Title>
	<div role="group" aria-label={label} class="flex flex-wrap gap-2">
		{#each options as option (option.value)}
			{@const selected = value === option.value}
			<Button
				type="button"
				size="sm"
				variant={selected ? 'default' : 'outline'}
				aria-pressed={selected}
				onclick={() => (value = selected && allowClear ? '' : option.value)}
			>
				{#if option.icon}
					<HugeiconsIcon icon={option.icon} size={16} />
				{/if}
				{option.label}
			</Button>
		{/each}
		{@render trailing?.()}
	</div>
	{@render footer?.()}
	{#if error}
		<Field.Error>{error}</Field.Error>
	{/if}
</Field.Field>

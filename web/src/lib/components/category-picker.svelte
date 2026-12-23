<script lang="ts">
	import { createCategory, type Category } from '#lib/api/categories.js';
	import { ApiError } from '#lib/api/error.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import ChipGroup from '#lib/components/chip-group.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { track } from '#lib/toast.js';
	import Plus from '@lucide/svelte/icons/plus';

	let {
		value = $bindable(''),
		categories = $bindable([]),
		type,
		error
	}: {
		value?: string;
		categories?: Category[];
		type: Category['type'];
		error?: string;
	} = $props();

	let adding = $state(false);
	let name = $state('');
	let saving = $state(false);
	let failure = $state<string | null>(null);

	let options = $derived(
		categories
			.filter((category) => category.type === type)
			.map((category) => ({
				value: category.id,
				label: category.name,
				icon: CATEGORY_ICON[category.icon ?? ''] ?? TYPE_FALLBACK_ICON[category.type]
			}))
	);

	const close = () => {
		adding = false;
		name = '';
		failure = null;
	};

	const save = async () => {
		const trimmed = name.trim();
		if (!trimmed || saving) return;
		saving = true;
		failure = null;
		try {
			const created = await track(createCategory({ name: trimmed, type }), {
				loading: 'Adding category...',
				success: 'Category added'
			});
			categories = [...categories, created];
			value = created.id;
			close();
		} catch (error) {
			failure = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			saving = false;
		}
	};

	const keydown = (event: KeyboardEvent) => {
		if (event.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			save();
		} else if (event.key === 'Escape') {
			close();
		}
	};
</script>

<ChipGroup label="Category (optional)" {options} bind:value {error} allowClear>
	{#snippet trailing()}
		{#if !adding}
			<Button type="button" size="sm" variant="ghost" onclick={() => (adding = true)}>
				<Plus class="size-4" />
				New
			</Button>
		{/if}
	{/snippet}
	{#snippet footer()}
		{#if adding}
			<div class="flex gap-2">
				<Input
					class="min-w-0 flex-1"
					placeholder="Category name"
					aria-label="New category name"
					maxlength={50}
					autofocus
					bind:value={name}
					onkeydown={keydown}
				/>
				<Button type="button" disabled={saving || !name.trim()} onclick={save}>
					{saving ? 'Adding...' : 'Add'}
				</Button>
				<Button type="button" variant="outline" disabled={saving} onclick={close}>Cancel</Button>
			</div>
			{#if failure}
				<p role="alert" class="text-sm text-destructive">{failure}</p>
			{/if}
		{/if}
	{/snippet}
</ChipGroup>

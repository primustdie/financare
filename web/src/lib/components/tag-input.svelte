<script lang="ts">
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import X from '@lucide/svelte/icons/x';

	const MAX_TAGS = 10;
	const MAX_LENGTH = 30;

	let { tags = $bindable([]), error }: { tags?: string[]; error?: string } = $props();

	let draft = $state('');
	let full = $derived(tags.length >= MAX_TAGS);

	const commit = () => {
		const added = draft
			.split(',')
			.map((value) => value.trim().toLowerCase().slice(0, MAX_LENGTH))
			.filter(Boolean);
		draft = '';
		if (added.length) tags = [...new Set([...tags, ...added])].slice(0, MAX_TAGS);
	};

	const remove = (tag: string) => (tags = tags.filter((item) => item !== tag));

	const keydown = (event: KeyboardEvent) => {
		if (event.isComposing) return;
		if (event.key === 'Enter' || event.key === ',') {
			event.preventDefault();
			commit();
		} else if (event.key === 'Backspace' && !draft && tags.length) {
			tags = tags.slice(0, -1);
		}
	};
</script>

<Field.Field data-invalid={!!error}>
	<div class="flex items-center justify-between">
		<Field.Label for="tags">Tags (optional)</Field.Label>
		<span class="text-sm text-muted-foreground">{tags.length}/{MAX_TAGS}</span>
	</div>
	{#if tags.length}
		<ul class="flex flex-wrap gap-2">
			{#each tags as tag (tag)}
				<li class="flex items-center gap-1 bg-muted py-1 pr-1 pl-3 text-sm">
					{tag}
					<button
						type="button"
						aria-label="Remove tag {tag}"
						class="flex size-6 items-center justify-center hover:bg-foreground/10"
						onclick={() => remove(tag)}
					>
						<X class="size-3.5" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	<Input
		id="tags"
		placeholder={full ? 'Tag limit reached' : 'Type a tag, then press Enter'}
		maxlength={MAX_LENGTH}
		enterkeyhint="done"
		disabled={full}
		bind:value={draft}
		onkeydown={keydown}
		onblur={commit}
		aria-invalid={!!error}
	/>
	{#if error}
		<Field.Error>{error}</Field.Error>
	{/if}
</Field.Field>

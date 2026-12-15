<script lang="ts">
	import PhotoPicker from '#lib/components/photo-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { MAX_PHOTOS } from '#lib/photo.js';
	import type { PhotoUploads } from '#lib/photo-uploads.svelte.js';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import X from '@lucide/svelte/icons/x';

	let { photos }: { photos: PhotoUploads } = $props();
</script>

<Field.Field>
	<div class="flex items-center justify-between">
		<Field.Title>Receipt photos (optional)</Field.Title>
		<span class="text-sm text-muted-foreground">{photos.items.length}/{MAX_PHOTOS}</span>
	</div>
	<ul class="grid grid-cols-3 gap-3 sm:grid-cols-5">
		{#each photos.items as item (item.key)}
			<li class="relative aspect-square border border-border">
				<img src={item.preview} alt="Receipt preview" class="size-full object-cover" />
				{#if item.status === 'uploading'}
					<div class="absolute inset-0 flex items-center justify-center bg-background/70">
						<Loader2 class="size-5 animate-spin" />
					</div>
				{:else if item.status === 'failed'}
					<div
						class="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-background/85 p-1 text-center"
					>
						<span class="text-xs">{item.error}</span>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onclick={() => photos.retry(item.key)}
						>
							Retry
						</Button>
					</div>
				{/if}
				<button
					type="button"
					aria-label="Remove photo"
					onclick={() => photos.remove(item.key)}
					class="absolute top-1 right-1 flex size-6 items-center justify-center bg-primary text-primary-foreground"
				>
					<X class="size-3.5" />
				</button>
			</li>
		{/each}
		{#if photos.room > 0}
			<li><PhotoPicker limit={photos.room} onpick={(files) => photos.add(files)} /></li>
		{/if}
	</ul>
</Field.Field>

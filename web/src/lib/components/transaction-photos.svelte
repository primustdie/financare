<script lang="ts">
	import { ApiError } from '#lib/api/error.js';
	import { attachImage, deleteImage, type TransactionImage } from '#lib/api/transactions.js';
	import { uploadPhoto } from '#lib/api/uploads.js';
	import PhotoPicker from '#lib/components/photo-picker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { compressPhoto, MAX_PHOTOS } from '#lib/photo.js';
	import { toast, track } from '#lib/toast.js';
	import X from '@lucide/svelte/icons/x';

	let {
		transactionId,
		images,
		onchange
	}: { transactionId: string; images: TransactionImage[]; onchange: () => Promise<unknown> } =
		$props();

	let busy = $state(false);
	let viewing = $state<TransactionImage | null>(null);
	let confirming = $state(false);
	let removing = $state(false);

	let room = $derived(MAX_PHOTOS - images.length);

	const addPhoto = async (file: File) => {
		await attachImage({ id: transactionId, image: await uploadPhoto(await compressPhoto(file)) });
	};

	const add = async (files: File[]) => {
		busy = true;
		try {
			for (const file of files) {
				await track(addPhoto(file), {
					loading: 'Uploading photo...',
					success: 'Photo added'
				}).catch(() => {});
			}
		} finally {
			await onchange();
			busy = false;
		}
	};

	const remove = async () => {
		if (!viewing) return;
		removing = true;
		try {
			await track(deleteImage({ id: transactionId, imageId: viewing.id }), {
				loading: 'Deleting photo...',
				success: 'Photo deleted'
			});
			close();
			await onchange();
		} catch (error) {
			if (!(error instanceof ApiError)) toast.error('Something went wrong');
		} finally {
			removing = false;
		}
	};

	const close = () => {
		viewing = null;
		confirming = false;
	};

	const keydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && viewing) close();
	};
</script>

<svelte:window onkeydown={keydown} />

<div class="flex flex-col gap-2">
	<div class="flex items-center justify-between">
		<h2 class="font-semibold">Receipt photos</h2>
		<span class="text-sm text-muted-foreground">{images.length}/{MAX_PHOTOS}</span>
	</div>
	<ul class="grid grid-cols-3 gap-3 sm:grid-cols-5">
		{#each images as image, index (image.id)}
			<li>
				<button type="button" class="block w-full" onclick={() => (viewing = image)}>
					<img
						src={image.url}
						alt={`Receipt ${index + 1}`}
						class="aspect-square w-full border object-cover"
					/>
				</button>
			</li>
		{/each}
		{#if room > 0}
			<li><PhotoPicker limit={room} disabled={busy} {busy} onpick={add} /></li>
		{/if}
	</ul>
</div>

{#if viewing}
	<div
		role="dialog"
		aria-modal="true"
		aria-label="Receipt photo"
		class="fixed inset-0 z-[60] flex flex-col bg-black/90"
	>
		<div class="flex items-center justify-between gap-2 p-4">
			<Button variant="secondary" size="icon" aria-label="Close" onclick={close}>
				<X />
			</Button>
			{#if confirming}
				<div class="flex items-center gap-2">
					<span class="text-sm text-white">Delete this photo?</span>
					<Button variant="secondary" disabled={removing} onclick={() => (confirming = false)}>
						Cancel
					</Button>
					<Button variant="destructive" disabled={removing} onclick={remove}>
						{removing ? 'Deleting...' : 'Delete'}
					</Button>
				</div>
			{:else}
				<Button variant="secondary" onclick={() => (confirming = true)}>Delete</Button>
			{/if}
		</div>
		<button
			type="button"
			aria-label="Close"
			class="flex min-h-0 flex-1 items-center justify-center p-4"
			onclick={close}
		>
			<img src={viewing.url} alt="Receipt" class="max-h-full max-w-full object-contain" />
		</button>
	</div>
{/if}

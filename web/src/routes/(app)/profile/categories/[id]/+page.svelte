<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import CategoryForm from '#lib/components/profile/category-form.svelte';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let category = $state<Category | null>(null);
	let message = $state<string | null>(null);

	onMount(async () => {
		try {
			category = (await listCategories()).find((item) => item.id === page.params.id) ?? null;
			message = category ? null : 'Category not found';
		} catch {
			message = 'Failed to load the category';
		}
	});
</script>

<svelte:head>
	<title>Edit category · Financare</title>
</svelte:head>

{#if category}
	<CategoryForm existing={category} />
{:else if !message}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon"
				href={resolve('/(app)/profile/categories')}
				aria-label="Back"
			>
				<ArrowLeft />
			</Button>
			<h1 class="text-xl font-bold">Edit category</h1>
		</div>
		<ProfileSkeleton part="form" />
	</div>
{:else}
	<div class="flex flex-col items-center gap-3">
		<p class="text-muted-foreground">{message}</p>
		<Button variant="outline" href={resolve('/(app)/profile/categories')}>Back</Button>
	</div>
{/if}

<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getDebt, type Debt } from '#lib/api/debts.js';
	import { ApiError } from '#lib/api/error.js';
	import DebtForm from '#lib/components/debts/debt-form.svelte';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount } from 'svelte';

	let debt = $state<Debt | null>(null);
	let message = $state<string | null>(null);

	onMount(async () => {
		try {
			debt = await getDebt(page.params.id ?? '');
		} catch (error) {
			message =
				error instanceof ApiError && error.status === 404
					? 'Debt not found'
					: 'Failed to load the debt';
		}
	});
</script>

<svelte:head>
	<title>Edit debt · Financare</title>
</svelte:head>

{#if debt}
	<DebtForm existing={debt} />
{:else if !message}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<div class="flex items-center gap-2">
			<Button variant="ghost" size="icon" href={resolve('/(app)/profile/debts')} aria-label="Back">
				<ArrowLeft />
			</Button>
			<h1 class="text-xl font-bold">Edit debt</h1>
		</div>
		<ProfileSkeleton part="form" />
	</div>
{:else}
	<div class="flex flex-col items-center gap-3">
		<p class="text-muted-foreground">{message}</p>
		<Button variant="outline" href={resolve('/(app)/profile/debts')}>Back</Button>
	</div>
{/if}

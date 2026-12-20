<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { getTransaction, type Transaction } from '#lib/api/transactions.js';
	import TransactionsSkeleton from '#lib/components/transactions/transactions-skeleton.svelte';
	import TransactionForm from '#lib/components/transactions/transaction-form.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let transaction = $state<Transaction | null>(null);
	let failed = $state(false);

	const load = async () => {
		failed = false;
		try {
			transaction = await getTransaction(page.params.id!);
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

{#if transaction}
	<TransactionForm {transaction} />
{:else if failed}
	<div class="flex flex-col items-center gap-3 rounded-none border p-6">
		<p class="text-muted-foreground">Failed to load the transaction</p>
		<Button variant="outline" size="sm" onclick={load}>Try again</Button>
	</div>
{:else}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon"
				href={resolve('/(app)/transactions/[id]', { id: page.params.id! })}
				aria-label="Back"
			>
				<ArrowLeft />
			</Button>
			<h1 class="text-xl font-bold">Edit transaction</h1>
		</div>
		<TransactionsSkeleton part="form" />
	</div>
{/if}

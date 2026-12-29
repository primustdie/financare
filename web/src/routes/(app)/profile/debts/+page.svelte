<script lang="ts">
	import { resolve } from '$app/paths';
	import { listDebts, type DebtDirection, type DebtList } from '#lib/api/debts.js';
	import { auth } from '#lib/auth.svelte.js';
	import DebtCard from '#lib/components/debts/debt-card.svelte';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { DIRECTIONS } from '#lib/debt-schema.js';
	import { formatMoney } from '#lib/format.js';
	import { stagger } from '#lib/motion.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';

	type Filter = 'ALL' | DebtDirection;

	const FILTERS: { value: Filter; label: string }[] = [
		{ value: 'ALL', label: 'All' },
		{ value: 'PAYABLE', label: DIRECTIONS.PAYABLE.label },
		{ value: 'RECEIVABLE', label: DIRECTIONS.RECEIVABLE.label }
	];

	let result = $state<DebtList | null>(null);
	let failed = $state(false);
	let filter = $state<Filter>('ALL');
	let showPaid = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let visible = $derived(
		(result?.debts ?? []).filter((debt) => filter === 'ALL' || debt.direction === filter)
	);
	let open = $derived(visible.filter((debt) => debt.status === 'OPEN'));
	let paid = $derived(visible.filter((debt) => debt.status === 'PAID'));

	const load = async () => {
		failed = false;
		try {
			result = await listDebts();
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>Debts · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Debts</h1>
		<Button size="sm" href={resolve('/(app)/profile/debts/new')}>
			<Plus />
			Add
		</Button>
	</div>

	{#if failed}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">Failed to load debts</p>
			<Button variant="outline" onclick={load}>Try again</Button>
		</div>
	{:else if !result}
		<ProfileSkeleton part="cards" />
	{:else}
		<div class="grid grid-cols-2 gap-3">
			<div class="flex flex-col gap-1 rounded-none border bg-card p-4">
				<p class="text-sm text-muted-foreground">You owe</p>
				<p class="text-lg font-bold">
					{formatMoney({ amount: result.summary.payable_remaining, hidden })}
				</p>
			</div>
			<div class="flex flex-col gap-1 rounded-none border bg-card p-4">
				<p class="text-sm text-muted-foreground">Owed to you</p>
				<p class="text-lg font-bold">
					{formatMoney({ amount: result.summary.receivable_remaining, hidden })}
				</p>
			</div>
		</div>

		{#if result.summary.overdue_count > 0}
			<p role="status" class="text-sm font-medium text-destructive">
				{result.summary.overdue_count}
				{result.summary.overdue_count === 1 ? 'debt is' : 'debts are'} overdue
			</p>
		{/if}

		<div role="group" aria-label="Filter" class="flex gap-2">
			{#each FILTERS as item (item.value)}
				<Button
					size="sm"
					variant={filter === item.value ? 'default' : 'outline'}
					aria-pressed={filter === item.value}
					onclick={() => (filter = item.value)}
				>
					{item.label}
				</Button>
			{/each}
		</div>

		{#if !result.debts.length}
			<div class="flex flex-col items-center gap-2 py-10 text-center">
				<p class="font-semibold">No debts yet</p>
				<p class="text-sm text-muted-foreground">
					Track money you owe or money others owe you, and record repayments as they happen.
				</p>
			</div>
		{:else}
			{#if open.length}
				<ul use:stagger class="flex flex-col gap-3">
					{#each open as debt (debt.id)}
						<DebtCard {debt} {hidden} />
					{/each}
				</ul>
			{:else}
				<p class="py-6 text-center text-muted-foreground">Nothing outstanding</p>
			{/if}

			{#if paid.length}
				<Button variant="outline" onclick={() => (showPaid = !showPaid)}>
					{showPaid ? 'Hide' : 'Show'} paid ({paid.length})
				</Button>
				{#if showPaid}
					<ul class="flex flex-col gap-3">
						{#each paid as debt (debt.id)}
							<DebtCard {debt} {hidden} />
						{/each}
					</ul>
				{/if}
			{/if}
		{/if}
	{/if}
</div>

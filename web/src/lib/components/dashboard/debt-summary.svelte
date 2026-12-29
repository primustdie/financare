<script lang="ts">
	import { resolve } from '$app/paths';
	import type { DebtList } from '#lib/api/debts.js';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import { DIRECTIONS } from '#lib/debt-schema.js';
	import { formatMoney } from '#lib/format.js';
	import { stagger } from '#lib/motion.js';
	import { dueLabel } from '#lib/plan-projection.js';
	import HandCoins from '@lucide/svelte/icons/hand-coins';

	const LIMIT = 3;

	let { data, today, hidden }: { data: DebtList; today: string; hidden: boolean } = $props();

	let open = $derived(data.debts.filter((debt) => debt.status === 'OPEN'));
	let shown = $derived(open.slice(0, LIMIT));
</script>

<section class="flex min-w-0 flex-col gap-3">
	<div class="flex items-center justify-between gap-3">
		<h2 class="flex items-center gap-2 text-xl font-bold">
			<HandCoins size={20} />
			Debts
		</h2>
		<a href={resolve('/(app)/profile/debts')} class="text-sm text-muted-foreground hover:underline">
			See all
		</a>
	</div>

	<div class="grid grid-cols-2 gap-3">
		<div class="flex flex-col gap-1 rounded-none border bg-card p-4">
			<p class="text-sm text-muted-foreground">You owe</p>
			<p class="text-lg font-bold">
				{formatMoney({ amount: data.summary.payable_remaining, hidden })}
			</p>
		</div>
		<div class="flex flex-col gap-1 rounded-none border bg-card p-4">
			<p class="text-sm text-muted-foreground">Owed to you</p>
			<p class="text-lg font-bold">
				{formatMoney({ amount: data.summary.receivable_remaining, hidden })}
			</p>
		</div>
	</div>

	{#if data.summary.overdue_count > 0}
		<p role="status" class="text-sm font-medium text-destructive">
			{data.summary.overdue_count}
			{data.summary.overdue_count === 1 ? 'debt is' : 'debts are'} overdue
		</p>
	{/if}

	<ul class="divide-y rounded-none border bg-card" use:stagger>
		{#each shown as debt (debt.id)}
			<li>
				<a
					href={resolve('/(app)/profile/debts/[id]', { id: debt.id })}
					class="flex items-center gap-3 px-4 py-3 hover:bg-muted"
				>
					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-2">
							<p class="truncate font-semibold">{debt.counterparty}</p>
							{#if debt.is_overdue}
								<StatusBadge label="Overdue" tone="warn" />
							{/if}
						</div>
						<p class="truncate text-sm text-muted-foreground">
							{DIRECTIONS[debt.direction].owner}{debt.due_date
								? ` · ${dueLabel({ key: debt.due_date, today })}`
								: ''}
						</p>
					</div>
					<p class="font-bold whitespace-nowrap">
						{debt.direction === 'RECEIVABLE' ? '+' : '-'}{formatMoney({
							amount: debt.remaining_amount,
							hidden
						})}
					</p>
				</a>
			</li>
		{/each}
	</ul>
	{#if open.length > LIMIT}
		<p class="text-sm text-muted-foreground">+{open.length - LIMIT} more open</p>
	{/if}
</section>

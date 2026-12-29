<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Debt } from '#lib/api/debts.js';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import { DIRECTIONS } from '#lib/debt-schema.js';
	import { formatMoney } from '#lib/format.js';
	import { formatDayKey } from '#lib/plan-projection.js';

	let { debt, hidden }: { debt: Debt; hidden: boolean } = $props();

	let percent = $derived(Math.min(100, Math.round((debt.paid_amount / debt.amount) * 100)));
</script>

<li>
	<a
		href={resolve('/(app)/profile/debts/[id]', { id: debt.id })}
		class="flex flex-col gap-3 rounded-none border bg-card p-4 hover:bg-muted"
	>
		<div class="flex items-start justify-between gap-3">
			<div class="flex min-w-0 flex-col gap-1">
				<div class="flex items-center gap-2">
					<p class="truncate font-semibold">{debt.counterparty}</p>
					{#if debt.status === 'PAID'}
						<StatusBadge label="Paid" tone="good" />
					{:else if debt.is_overdue}
						<StatusBadge label="Overdue" tone="warn" />
					{/if}
				</div>
				<p class="text-sm text-muted-foreground">
					{DIRECTIONS[debt.direction].owner}{debt.due_date
						? ` · due ${formatDayKey(debt.due_date)}`
						: ''}
				</p>
			</div>
			<div class="flex flex-col items-end">
				<p class="font-bold whitespace-nowrap">
					{formatMoney({
						amount: debt.status === 'PAID' ? debt.amount : debt.remaining_amount,
						hidden
					})}
				</p>
				{#if debt.status === 'OPEN' && debt.paid_amount > 0}
					<p class="text-xs whitespace-nowrap text-muted-foreground">
						of {formatMoney({ amount: debt.amount, hidden })}
					</p>
				{/if}
			</div>
		</div>
		<div
			role="progressbar"
			aria-label="Paid"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={percent}
			class="h-1.5 w-full bg-muted"
		>
			<div class="h-full bg-primary" style:width="{percent}%"></div>
		</div>
	</a>
</li>

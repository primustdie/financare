<script lang="ts">
	import { stagger } from '#lib/motion.js';
	import { resolve } from '$app/paths';
	import type { Account } from '#lib/api/accounts.js';
	import type { Category } from '#lib/api/categories.js';
	import type { TransactionSummary, TransactionType } from '#lib/api/dashboard.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import { formatMoney } from '#lib/format.js';
	import { Camera01Icon } from '@hugeicons/core-free-icons';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import ListIcon from '@lucide/svelte/icons/list';
	import MapPin from '@lucide/svelte/icons/map-pin';

	let {
		transactions,
		accounts,
		categories,
		hidden,
		timeZone,
		showDate
	}: {
		transactions: TransactionSummary[];
		accounts: Account[];
		categories: Category[];
		hidden: boolean;
		timeZone?: string;
		showDate: boolean;
	} = $props();

	const TONES: Record<TransactionType, string> = {
		INCOME: 'text-foreground',
		OUTCOME: 'text-foreground',
		TRANSFER: 'text-muted-foreground'
	};

	const SIGNS: Record<TransactionType, string> = { INCOME: '+', OUTCOME: '-', TRANSFER: '' };

	let accountNames = $derived(new Map(accounts.map((account) => [account.id, account.name])));
	let categoryById = $derived(new Map(categories.map((category) => [category.id, category])));

	const accountName = (id: string | null) => (id ? (accountNames.get(id) ?? 'Archived') : '-');

	const format = (value: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat('en-GB', { timeZone, ...options }).format(new Date(value));

	const iconOf = (transaction: TransactionSummary) => {
		const key = categoryById.get(transaction.category_id ?? '')?.icon;
		if (transaction.type !== 'TRANSFER' && key && CATEGORY_ICON[key]) return CATEGORY_ICON[key];
		return TYPE_FALLBACK_ICON[transaction.type];
	};
</script>

{#snippet meta(transaction: TransactionSummary)}
	{#if transaction.location || transaction.items_count > 0}
		<p class="flex min-w-0 items-center gap-4 text-sm text-muted-foreground">
			{#if transaction.location}
				<span class="flex min-w-0 items-center gap-1.5">
					<MapPin class="size-4 shrink-0" />
					<span class="truncate">{transaction.location}</span>
				</span>
			{/if}
			{#if transaction.items_count > 0}
				<span class="flex shrink-0 items-center gap-1.5">
					<ListIcon class="size-4" />
					{transaction.items_count}
					{transaction.items_count === 1 ? 'item' : 'items'}
				</span>
			{/if}
		</p>
	{/if}
{/snippet}

<ul use:stagger>
	{#each transactions as transaction, index (transaction.id)}
		<li class="flex gap-3">
			<div class="w-12 shrink-0 pt-4 text-right">
				<p class="text-sm font-semibold">
					{format(transaction.date, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
				</p>
				{#if showDate}
					<p class="text-xs text-muted-foreground">
						{format(transaction.date, { day: 'numeric', month: 'short' })}
					</p>
				{/if}
			</div>
			<div class="flex flex-col items-center">
				<span class="mt-5 size-2.5 rounded-none bg-primary"></span>
				{#if index < transactions.length - 1}
					<span class="w-px flex-1 bg-border"></span>
				{/if}
			</div>
			<a
				href={resolve('/(app)/transactions/[id]', { id: transaction.id })}
				class="mb-3 flex min-w-0 flex-1 items-center gap-3 rounded-none border bg-card p-4 hover:bg-muted"
			>
				<div class="flex size-12 shrink-0 items-center justify-center rounded-none bg-muted">
					<HugeiconsIcon icon={iconOf(transaction)} size={22} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="flex items-center gap-2">
						<p class="truncate font-semibold">{transaction.name}</p>
						{#if transaction.source === 'AUTO'}
							<span class="rounded-none bg-muted px-2 py-0.5 text-xs font-medium">Auto</span>
						{/if}
					</div>
					<p class="truncate text-sm text-muted-foreground">
						{#if transaction.type === 'TRANSFER'}
							{accountName(transaction.account_id)} → {accountName(transaction.to_account_id)}
						{:else}
							{accountName(transaction.account_id)}
						{/if}
					</p>
					<div class="mt-0.5 md:hidden">{@render meta(transaction)}</div>
				</div>
				<div class="hidden min-w-0 flex-1 md:block">{@render meta(transaction)}</div>
				<div class="flex flex-col items-end gap-1">
					<p class={['font-bold whitespace-nowrap', TONES[transaction.type]]}>
						{SIGNS[transaction.type]}{formatMoney({ amount: transaction.amount, hidden })}
					</p>
					{#if transaction.images_count > 0}
						<p class="flex items-center gap-1 text-sm text-muted-foreground">
							<HugeiconsIcon icon={Camera01Icon} size={14} />
							{transaction.images_count}
						</p>
					{/if}
				</div>
			</a>
		</li>
	{/each}
</ul>

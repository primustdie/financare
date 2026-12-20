<script lang="ts">
	import { stagger } from '#lib/motion.js';
	import { resolve } from '$app/paths';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listTemplates, recordTemplate, type Template } from '#lib/api/templates.js';
	import { auth } from '#lib/auth.svelte.js';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatMoney } from '#lib/format.js';
	import { track } from '#lib/toast.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount } from 'svelte';

	const TYPE_LABEL = { OUTCOME: 'Outcome', INCOME: 'Income', TRANSFER: 'Transfer' } as const;

	let templates = $state<Template[] | null>(null);
	let accounts = $state<Account[]>([]);
	let failed = $state(false);
	let recording = $state<string | null>(null);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);

	const accountName = (id: string | null) => accounts.find((account) => account.id === id)?.name;

	const accountsLabel = (template: Template) => {
		const from = accountName(template.account_id);
		if (template.type !== 'TRANSFER') return from;
		const to = accountName(template.to_account_id);
		return from && to ? `${from} → ${to}` : from;
	};

	const load = async () => {
		failed = false;
		try {
			const [list, accountResult] = await Promise.all([listTemplates(), listAccounts()]);
			templates = list;
			accounts = accountResult.accounts;
		} catch {
			failed = true;
		}
	};

	const record = async (template: Template) => {
		recording = template.id;
		try {
			await track(recordTemplate({ id: template.id, idempotencyKey: crypto.randomUUID() }), {
				loading: 'Recording...',
				success: `"${template.transaction_name}" recorded`
			});
			await load();
		} catch {
		} finally {
			recording = null;
		}
	};

	onMount(load);
</script>

<svelte:head>
	<title>Templates · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={resolve('/(app)/profile')} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="flex-1 text-xl font-bold">Templates</h1>
		<Button size="sm" href={resolve('/(app)/profile/templates/new')}>
			<Plus />
			Add
		</Button>
	</div>

	{#if failed}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">Failed to load templates</p>
			<Button variant="outline" onclick={load}>Try again</Button>
		</div>
	{:else if !templates}
		<ProfileSkeleton part="cards" />
	{:else if !templates.length}
		<div class="flex flex-col items-center gap-2 py-10 text-center">
			<p class="font-semibold">No templates yet</p>
			<p class="text-sm text-muted-foreground">
				Save transactions you record often, like lunch or a monthly bill.
			</p>
		</div>
	{:else}
		<ul use:stagger class="flex flex-col gap-3">
			{#each templates as template (template.id)}
				{@const label = accountsLabel(template)}
				{@const lines = template.items.filter((line) => line.kind === 'ITEM').length}
				{@const needsAccount =
					template.missing.includes('account_id') || template.missing.includes('to_account_id')}
				<li class="flex flex-col gap-3 rounded-none border bg-card p-4">
					<div class="flex items-start justify-between gap-3">
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<div class="flex items-center gap-2">
								<span class="truncate font-semibold">{template.name}</span>
								<span class="rounded-none bg-muted px-2 py-0.5 text-xs font-medium">
									{TYPE_LABEL[template.type]}
								</span>
							</div>
							<p class="truncate text-sm text-muted-foreground">
								{template.transaction_name}{label ? ` · ${label}` : ''}{lines
									? ` · ${lines} ${lines === 1 ? 'item' : 'items'}`
									: ''}
							</p>
						</div>
						<div class="flex flex-col items-end gap-1">
							<span class="font-semibold">
								{template.amount === null
									? 'Ask every time'
									: formatMoney({ amount: template.amount, hidden })}
							</span>
						</div>
					</div>
					{#if needsAccount}
						<span class="self-start rounded-none bg-muted px-2 py-0.5 text-xs">
							Choose account
						</span>
					{/if}
					<div class="flex gap-2">
						{#if !template.missing.length}
							<Button
								size="sm"
								class="flex-1"
								disabled={recording !== null}
								onclick={() => record(template)}
							>
								Record now
							</Button>
						{/if}
						<Button
							size="sm"
							variant="outline"
							class="flex-1"
							href={resolve('/(app)/profile/templates/[id]', { id: template.id })}
						>
							Edit
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

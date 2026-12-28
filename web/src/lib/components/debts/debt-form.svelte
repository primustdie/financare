<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { createDebt, updateDebt, type Debt } from '#lib/api/debts.js';
	import { auth } from '#lib/auth.svelte.js';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import AmountInput from '#lib/components/amount-input.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import {
		debtDefaults,
		debtSchema,
		DIRECTIONS,
		toDebtCreate,
		toDebtUpdate
	} from '#lib/debt-schema.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { invalid, track } from '#lib/toast.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount, untrack } from 'svelte';

	let { existing }: { existing?: Debt } = $props();

	const FIELDS = ['direction', 'counterparty', 'amount', 'due_date', 'note', 'account_id'];

	const back = untrack(() =>
		existing
			? resolve('/(app)/profile/debts/[id]', { id: existing.id })
			: resolve('/(app)/profile/debts')
	);

	let values = $state(untrack(() => debtDefaults(existing)));
	let accounts = $state<Account[]>([]);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);

	onMount(async () => {
		if (existing) return;
		try {
			accounts = (await listAccounts()).accounts;
		} catch {
			accounts = [];
		}
	});

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = debtSchema.safeParse(values);
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			invalid(errors);
			return;
		}
		errors = {};

		submitting = true;
		try {
			if (existing) {
				await track(updateDebt({ id: existing.id, input: toDebtUpdate(parsed.data) }), {
					loading: 'Saving debt...',
					success: 'Debt updated'
				});
				await goto(back);
			} else {
				const created = await track(createDebt(toDebtCreate(parsed.data)), {
					loading: 'Saving debt...',
					success: 'Debt saved'
				});
				await goto(resolve('/(app)/profile/debts/[id]', { id: created.id }));
			}
		} catch (error) {
			const result = fromApi(error, FIELDS);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};
</script>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={back} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">{existing ? 'Edit debt' : 'New debt'}</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			{#if !existing}
				<div role="group" aria-label="Direction" class="grid grid-cols-2 gap-2">
					{#each Object.entries(DIRECTIONS) as [value, item] (value)}
						<Button
							type="button"
							variant={values.direction === value ? 'default' : 'outline'}
							aria-pressed={values.direction === value}
							onclick={() => (values.direction = value as typeof values.direction)}
						>
							{item.label}
						</Button>
					{/each}
				</div>
			{/if}

			<Field.Field data-invalid={!!errors.counterparty}>
				<Field.Label for="counterparty">
					{values.direction === 'PAYABLE' ? 'Who do you owe?' : 'Who owes you?'}
				</Field.Label>
				<Input
					id="counterparty"
					placeholder="Budi"
					maxlength={100}
					bind:value={values.counterparty}
					aria-invalid={!!errors.counterparty}
				/>
				{#if errors.counterparty}
					<Field.Error>{errors.counterparty}</Field.Error>
				{/if}
			</Field.Field>

			<AmountInput id="amount" label="Amount" bind:value={values.amount} error={errors.amount} />

			<Field.Field data-invalid={!!errors.due_date}>
				<Field.Label for="due_date">Due date (optional)</Field.Label>
				<Input
					id="due_date"
					type="date"
					bind:value={values.due_date}
					aria-invalid={!!errors.due_date}
				/>
				{#if errors.due_date}
					<Field.Error>{errors.due_date}</Field.Error>
				{/if}
			</Field.Field>

			<Field.Field data-invalid={!!errors.note}>
				<Field.Label for="note">Note (optional)</Field.Label>
				<Textarea id="note" bind:value={values.note} aria-invalid={!!errors.note} />
				{#if errors.note}
					<Field.Error>{errors.note}</Field.Error>
				{/if}
			</Field.Field>

			{#if !existing && accounts.length > 0}
				<div class="flex flex-col gap-1">
					<AccountPicker
						label={DIRECTIONS[values.direction].accountHint}
						{accounts}
						{hidden}
						bind:value={values.account_id}
						error={errors.account_id}
						allowClear
					/>
					<p class="text-sm text-muted-foreground">
						Choose an account to record the money as a transaction. Leave it empty to only track the
						debt.
					</p>
				</div>
			{/if}

			{#if formError}
				<Field.Error>{formError}</Field.Error>
			{/if}

			<Button type="submit" disabled={submitting}>
				{submitting ? 'Saving...' : existing ? 'Save changes' : 'Save debt'}
			</Button>
		</Field.Group>
	</form>
</div>

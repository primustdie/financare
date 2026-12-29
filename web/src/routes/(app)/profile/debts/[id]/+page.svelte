<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import {
		addDebtPayment,
		deleteDebt,
		deleteDebtPayment,
		getDebt,
		type DebtDetail
	} from '#lib/api/debts.js';
	import { ApiError } from '#lib/api/error.js';
	import { auth } from '#lib/auth.svelte.js';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import AmountInput from '#lib/components/amount-input.svelte';
	import StatusBadge from '#lib/components/plans/status-badge.svelte';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { DIRECTIONS, paymentSchema } from '#lib/debt-schema.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { formatMoney } from '#lib/format.js';
	import { formatDayKey } from '#lib/plan-projection.js';
	import { invalid, track } from '#lib/toast.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Pencil from '@lucide/svelte/icons/pencil';
	import { onMount } from 'svelte';

	const FIELDS = ['amount', 'note', 'account_id', 'paid_at'];

	const back = resolve('/(app)/profile/debts');

	let debt = $state<DebtDetail | null>(null);
	let accounts = $state<Account[]>([]);
	let message = $state<string | null>(null);

	let amount = $state('');
	let note = $state('');
	let accountId = $state('');
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);
	let removingPayment = $state<string | null>(null);
	let confirmingPayment = $state<string | null>(null);
	let confirmingDelete = $state(false);
	let deleting = $state(false);

	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let percent = $derived(
		debt ? Math.min(100, Math.round((debt.paid_amount / debt.amount) * 100)) : 0
	);

	const formatDate = (iso: string) =>
		new Intl.DateTimeFormat('en-GB', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
			timeZone: auth.user?.timezone
		}).format(new Date(iso));

	const load = async () => {
		try {
			debt = await getDebt(page.params.id ?? '');
		} catch (error) {
			message =
				error instanceof ApiError && error.status === 404
					? 'Debt not found'
					: 'Failed to load the debt';
		}
	};

	onMount(async () => {
		await load();
		try {
			accounts = (await listAccounts()).accounts;
		} catch {
			accounts = [];
		}
	});

	const refresh = async (id: string) => {
		debt = await getDebt(id);
	};

	const payInFull = () => {
		if (debt) amount = String(debt.remaining_amount);
	};

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		if (!debt) return;
		formError = null;

		const parsed = paymentSchema(debt.remaining_amount).safeParse({
			amount,
			note,
			account_id: accountId
		});
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			invalid(errors);
			return;
		}
		errors = {};

		submitting = true;
		try {
			const updated = await track(
				addDebtPayment({
					id: debt.id,
					input: {
						amount: Number(parsed.data.amount),
						note: parsed.data.note || null,
						...(parsed.data.account_id && { account_id: parsed.data.account_id })
					}
				}),
				{
					loading: 'Recording payment...',
					success: (result) => (result.status === 'PAID' ? 'Debt fully paid' : 'Payment recorded')
				}
			);
			amount = '';
			note = '';
			accountId = '';
			await refresh(updated.id);
		} catch (error) {
			const result = fromApi(error, FIELDS);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};

	const removePayment = async (paymentId: string) => {
		if (!debt) return;
		removingPayment = paymentId;
		try {
			const updated = await track(deleteDebtPayment({ id: debt.id, paymentId }), {
				loading: 'Removing payment...',
				success: 'Payment removed'
			});
			confirmingPayment = null;
			await refresh(updated.id);
		} catch {
		} finally {
			removingPayment = null;
		}
	};

	const remove = async () => {
		if (!debt) return;
		deleting = true;
		formError = null;
		try {
			await track(deleteDebt(debt.id), {
				loading: 'Deleting debt...',
				success: 'Debt deleted'
			});
			await goto(back);
		} catch (error) {
			formError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			deleting = false;
		}
	};
</script>

<svelte:head>
	<title>{debt ? debt.counterparty : 'Debt'} · Financare</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={back} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="min-w-0 flex-1 truncate text-xl font-bold">{debt?.counterparty ?? 'Debt'}</h1>
		{#if debt}
			<Button
				size="sm"
				variant="outline"
				href={resolve('/(app)/profile/debts/[id]/edit', { id: debt.id })}
			>
				<Pencil />
				Edit
			</Button>
		{/if}
	</div>

	{#if message}
		<div class="flex flex-col items-center gap-3">
			<p class="text-muted-foreground">{message}</p>
			<Button variant="outline" href={back}>Back</Button>
		</div>
	{:else if !debt}
		<ProfileSkeleton part="cards" />
	{:else}
		<div class="flex flex-col gap-4 rounded-none border bg-card p-5">
			<div class="flex items-center gap-2">
				<StatusBadge label={DIRECTIONS[debt.direction].owner} />
				{#if debt.status === 'PAID'}
					<StatusBadge label="Paid" tone="good" />
				{:else if debt.is_overdue}
					<StatusBadge label="Overdue" tone="warn" />
				{/if}
			</div>
			<div class="flex flex-col gap-1">
				<p class="text-sm text-muted-foreground">
					{debt.status === 'PAID' ? 'Total' : 'Remaining'}
				</p>
				<p class="text-3xl font-bold">
					{formatMoney({
						amount: debt.status === 'PAID' ? debt.amount : debt.remaining_amount,
						hidden
					})}
				</p>
			</div>
			<div
				role="progressbar"
				aria-label="Paid"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={percent}
				class="h-2 w-full bg-muted"
			>
				<div class="h-full bg-primary" style:width="{percent}%"></div>
			</div>
			<dl class="grid grid-cols-2 gap-3 text-sm">
				<div>
					<dt class="text-muted-foreground">Total</dt>
					<dd class="font-medium">{formatMoney({ amount: debt.amount, hidden })}</dd>
				</div>
				<div>
					<dt class="text-muted-foreground">Paid</dt>
					<dd class="font-medium">{formatMoney({ amount: debt.paid_amount, hidden })}</dd>
				</div>
				<div>
					<dt class="text-muted-foreground">Since</dt>
					<dd class="font-medium">{formatDate(debt.incurred_at)}</dd>
				</div>
				<div>
					<dt class="text-muted-foreground">Due</dt>
					<dd class="font-medium">
						{debt.due_date ? formatDayKey(debt.due_date) : 'No due date'}
					</dd>
				</div>
			</dl>
			{#if debt.note}
				<p class="text-sm whitespace-pre-line text-muted-foreground">{debt.note}</p>
			{/if}
		</div>

		{#if debt.status === 'OPEN'}
			<form onsubmit={submit} novalidate>
				<Field.Group>
					<h2 class="text-lg font-bold">
						{debt.direction === 'PAYABLE' ? 'Record a payment' : 'Record a repayment'}
					</h2>
					<div class="flex flex-col gap-1">
						<AmountInput
							id="payment_amount"
							label="Amount"
							bind:value={amount}
							error={errors.amount}
						/>
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="self-center"
							onclick={payInFull}
						>
							Pay in full
						</Button>
					</div>

					<Field.Field data-invalid={!!errors.note}>
						<Field.Label for="payment_note">Note (optional)</Field.Label>
						<Textarea id="payment_note" bind:value={note} aria-invalid={!!errors.note} />
						{#if errors.note}
							<Field.Error>{errors.note}</Field.Error>
						{/if}
					</Field.Field>

					{#if accounts.length > 0}
						<AccountPicker
							label={DIRECTIONS[debt.direction].paymentHint}
							{accounts}
							{hidden}
							bind:value={accountId}
							error={errors.account_id}
							allowClear
						/>
					{/if}

					{#if formError}
						<Field.Error>{formError}</Field.Error>
					{/if}

					<Button type="submit" disabled={submitting}>
						{submitting ? 'Recording...' : 'Record payment'}
					</Button>
				</Field.Group>
			</form>
		{/if}

		<section class="flex flex-col gap-3">
			<h2 class="text-lg font-bold">Payments</h2>
			{#if !debt.payments.length}
				<p class="text-sm text-muted-foreground">No payments yet</p>
			{:else}
				<ul class="divide-y divide-border border border-border bg-card">
					{#each debt.payments as payment (payment.id)}
						<li class="flex flex-col gap-3 px-4 py-3">
							<div class="flex items-center justify-between gap-3">
								<div class="flex min-w-0 flex-col">
									<p class="font-semibold">{formatMoney({ amount: payment.amount, hidden })}</p>
									<p class="truncate text-sm text-muted-foreground">
										{formatDate(payment.paid_at)}{payment.note ? ` · ${payment.note}` : ''}
									</p>
								</div>
								{#if confirmingPayment !== payment.id}
									<Button
										size="sm"
										variant="ghost"
										class="text-destructive"
										onclick={() => (confirmingPayment = payment.id)}
									>
										Remove
									</Button>
								{/if}
							</div>
							{#if confirmingPayment === payment.id}
								<div class="flex flex-col gap-3">
									<p class="text-sm">
										Remove this payment?{payment.transaction_id
											? ' Its transaction moves to the trash.'
											: ''}
									</p>
									<div class="flex gap-2">
										<Button
											variant="outline"
											disabled={removingPayment !== null}
											onclick={() => (confirmingPayment = null)}
										>
											Cancel
										</Button>
										<Button
											variant="destructive"
											disabled={removingPayment !== null}
											onclick={() => removePayment(payment.id)}
										>
											{removingPayment === payment.id ? 'Removing...' : 'Remove'}
										</Button>
									</div>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		{#if confirmingDelete}
			<div class="flex flex-col gap-3 rounded-none border border-border p-4">
				<p class="text-sm">
					Delete the debt with {debt.counterparty}? Its payments are removed and any transactions
					recorded for it move to the trash.
				</p>
				<div class="flex gap-2">
					<Button variant="outline" disabled={deleting} onclick={() => (confirmingDelete = false)}>
						Cancel
					</Button>
					<Button variant="destructive" disabled={deleting} onclick={remove}>
						{deleting ? 'Deleting...' : 'Delete'}
					</Button>
				</div>
			</div>
		{:else}
			<Button variant="outline" class="text-destructive" onclick={() => (confirmingDelete = true)}>
				Delete debt
			</Button>
		{/if}
	{/if}
</div>

<script lang="ts">
	import { invalid, track } from '#lib/toast.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { listAccounts, type Account } from '#lib/api/accounts.js';
	import { listCategories, type Category } from '#lib/api/categories.js';
	import { ApiError } from '#lib/api/error.js';
	import {
		createTemplate,
		deleteTemplate,
		updateTemplate,
		type Template
	} from '#lib/api/templates.js';
	import { auth } from '#lib/auth.svelte.js';
	import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '#lib/category-icons.js';
	import AccountPicker from '#lib/components/account-picker.svelte';
	import AmountInput from '#lib/components/amount-input.svelte';
	import ChipGroup from '#lib/components/chip-group.svelte';
	import TagInput from '#lib/components/tag-input.svelte';
	import TransactionItems from '#lib/components/transaction-items.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { fromApi, fromZod, type FieldErrors } from '#lib/forms.js';
	import { templateDefaults, templateSchema, toTemplateInput } from '#lib/template-schema.js';
	import { applyRates, itemsTotal } from '#lib/transaction-items.js';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { onMount, untrack } from 'svelte';

	let { existing }: { existing?: Template } = $props();

	const TYPES = [
		{ value: 'OUTCOME', label: 'Outcome' },
		{ value: 'INCOME', label: 'Income' },
		{ value: 'TRANSFER', label: 'Transfer' }
	] as const;

	const FIELDS = [
		'name',
		'type',
		'transaction_name',
		'amount',
		'account_id',
		'to_account_id',
		'category_id',
		'location',
		'note',
		'tags',
		'items'
	];

	const back = resolve('/(app)/profile/templates');

	let values = $state(untrack(() => templateDefaults(existing)));
	let accounts = $state<Account[]>([]);
	let categories = $state<Category[]>([]);
	let errors = $state<FieldErrors>({});
	let formError = $state<string | null>(null);
	let submitting = $state(false);
	let removing = $state(false);
	let confirming = $state(false);

	let isTransfer = $derived(values.type === 'TRANSFER');
	let hidden = $derived(auth.user?.preferences.hide_balance ?? false);
	let destinations = $derived(accounts.filter((account) => account.id !== values.account_id));
	let categoryOptions = $derived(
		categories
			.filter((category) => category.type === values.type)
			.map((category) => ({
				value: category.id,
				label: category.name,
				icon: CATEGORY_ICON[category.icon ?? ''] ?? TYPE_FALLBACK_ICON[category.type]
			}))
	);

	let lineTotals = $derived(applyRates({ items: values.items }));
	let total = $derived(itemsTotal({ items: lineTotals.map((price) => ({ total_price: price })) }));
	let lastTotal = untrack(() =>
		itemsTotal({
			items: applyRates({ items: values.items }).map((price) => ({ total_price: price }))
		})
	);

	$effect(() => {
		if (total === lastTotal) return;
		lastTotal = total;
		if (total > 0) values.amount = String(total);
	});

	const selectType = (type: (typeof TYPES)[number]['value']) => {
		values.type = type;
		values.category_id = '';
		values.to_account_id = '';
		if (type === 'TRANSFER') values.items = [];
		errors = {};
	};

	onMount(async () => {
		const [accountResult, categoryResult] = await Promise.allSettled([
			listAccounts(),
			listCategories()
		]);
		if (accountResult.status === 'fulfilled') accounts = accountResult.value.accounts;
		if (categoryResult.status === 'fulfilled') categories = categoryResult.value;
	});

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		formError = null;

		const parsed = templateSchema.safeParse({
			...values,
			items: values.items.map((item, index) => ({ ...item, total_price: lineTotals[index] }))
		});
		if (!parsed.success) {
			errors = fromZod(parsed.error);
			invalid(errors);
			return;
		}
		errors = {};

		submitting = true;
		try {
			const input = toTemplateInput(parsed.data);
			if (existing) {
				await track(updateTemplate({ id: existing.id, input }), {
					loading: 'Saving template...',
					success: 'Template updated'
				});
			} else {
				await track(createTemplate(input), {
					loading: 'Saving template...',
					success: 'Template saved'
				});
			}
			await goto(back);
		} catch (error) {
			const result = fromApi(error, FIELDS);
			errors = result.fields;
			formError = result.form;
		} finally {
			submitting = false;
		}
	};

	const remove = async () => {
		if (!existing) return;
		removing = true;
		formError = null;
		try {
			await track(deleteTemplate(existing.id), {
				loading: 'Deleting template...',
				success: 'Template deleted'
			});
			await goto(back);
		} catch (error) {
			formError = error instanceof ApiError ? error.message : 'Something went wrong';
		} finally {
			removing = false;
		}
	};
</script>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
	<div class="flex items-center gap-2">
		<Button variant="ghost" size="icon" href={back} aria-label="Back">
			<ArrowLeft />
		</Button>
		<h1 class="text-xl font-bold">{existing ? 'Edit template' : 'New template'}</h1>
	</div>

	<form onsubmit={submit} novalidate>
		<Field.Group>
			<Field.Field data-invalid={!!errors.name}>
				<Field.Label for="name">Template name</Field.Label>
				<Input
					id="name"
					placeholder="Office lunch"
					maxlength={50}
					bind:value={values.name}
					aria-invalid={!!errors.name}
				/>
				{#if errors.name}
					<Field.Error>{errors.name}</Field.Error>
				{/if}
			</Field.Field>

			<div role="group" aria-label="Type" class="grid grid-cols-3 gap-2">
				{#each TYPES as item (item.value)}
					<Button
						type="button"
						variant={values.type === item.value ? 'default' : 'outline'}
						aria-pressed={values.type === item.value}
						onclick={() => selectType(item.value)}
					>
						{item.label}
					</Button>
				{/each}
			</div>

			<Field.Field data-invalid={!!errors.transaction_name}>
				<Field.Label for="transaction_name">Transaction name</Field.Label>
				<Input
					id="transaction_name"
					placeholder={isTransfer ? 'Top up wallet' : 'Lunch'}
					maxlength={100}
					bind:value={values.transaction_name}
					aria-invalid={!!errors.transaction_name}
				/>
				{#if errors.transaction_name}
					<Field.Error>{errors.transaction_name}</Field.Error>
				{/if}
			</Field.Field>

			<div class="flex flex-col gap-1">
				<AmountInput
					id="amount"
					label="Amount (optional)"
					bind:value={values.amount}
					error={errors.amount}
				/>
				<p class="text-center text-sm text-muted-foreground">
					Leave empty to enter the amount each time
				</p>
			</div>

			<AccountPicker
				label={isTransfer ? 'From account (optional)' : 'Account (optional)'}
				{accounts}
				{hidden}
				bind:value={values.account_id}
				error={errors.account_id}
				allowClear
			/>

			{#if isTransfer}
				<AccountPicker
					label="To account (optional)"
					accounts={destinations}
					{hidden}
					bind:value={values.to_account_id}
					error={errors.to_account_id}
					allowClear
				/>
			{:else}
				<ChipGroup
					label="Category (optional)"
					options={categoryOptions}
					bind:value={values.category_id}
					error={errors.category_id}
					allowClear
				/>
				<TransactionItems bind:items={values.items} totals={lineTotals} {errors} />
			{/if}

			<Field.Field data-invalid={!!errors.location}>
				<Field.Label for="location">Location (optional)</Field.Label>
				<Input id="location" bind:value={values.location} aria-invalid={!!errors.location} />
				{#if errors.location}
					<Field.Error>{errors.location}</Field.Error>
				{/if}
			</Field.Field>

			<Field.Field data-invalid={!!errors.note}>
				<Field.Label for="note">Note (optional)</Field.Label>
				<Textarea id="note" bind:value={values.note} aria-invalid={!!errors.note} />
				{#if errors.note}
					<Field.Error>{errors.note}</Field.Error>
				{/if}
			</Field.Field>

			<TagInput bind:tags={values.tags} error={errors.tags} />

			{#if formError}
				<Field.Error>{formError}</Field.Error>
			{/if}

			<Button type="submit" disabled={submitting || removing}>
				{submitting ? 'Saving...' : existing ? 'Save changes' : 'Save template'}
			</Button>
		</Field.Group>
	</form>

	{#if existing}
		{#if confirming}
			<div class="flex flex-col gap-3 rounded-none border border-border p-4">
				<p class="text-sm">Delete "{existing.name}"? Transactions recorded from it are kept.</p>
				<div class="flex gap-2">
					<Button variant="outline" disabled={removing} onclick={() => (confirming = false)}>
						Cancel
					</Button>
					<Button variant="destructive" disabled={removing} onclick={remove}>
						{removing ? 'Deleting...' : 'Delete'}
					</Button>
				</div>
			</div>
		{:else}
			<Button variant="outline" class="text-destructive" onclick={() => (confirming = true)}>
				Delete template
			</Button>
		{/if}
	{/if}
</div>

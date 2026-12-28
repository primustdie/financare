import type { Debt, DebtCreate, DebtDirection, DebtUpdate } from '#lib/api/debts.js';
import z from 'zod';

const MAX_AMOUNT = 999_999_999_999;

const amount = z
	.string()
	.refine((value) => Number(value) > 0, 'Amount must be more than 0')
	.refine((value) => Number(value) <= MAX_AMOUNT, 'Amount is too large');

export const debtSchema = z.object({
	direction: z.enum(['PAYABLE', 'RECEIVABLE']),
	counterparty: z
		.string()
		.trim()
		.min(1, 'Name is required')
		.max(100, 'Name is at most 100 characters'),
	amount,
	due_date: z.string(),
	note: z.string().trim().max(1000, 'At most 1000 characters'),
	account_id: z.string()
});

export type DebtValues = z.infer<typeof debtSchema>;

export const debtDefaults = (debt?: Debt): DebtValues => ({
	direction: debt?.direction ?? 'PAYABLE',
	counterparty: debt?.counterparty ?? '',
	amount: debt ? String(debt.amount) : '',
	due_date: debt?.due_date ?? '',
	note: debt?.note ?? '',
	account_id: ''
});

export const toDebtCreate = (values: DebtValues): DebtCreate => ({
	direction: values.direction,
	counterparty: values.counterparty,
	amount: Number(values.amount),
	due_date: values.due_date || null,
	note: values.note || null,
	...(values.account_id && { account_id: values.account_id })
});

export const toDebtUpdate = (values: DebtValues): DebtUpdate => ({
	counterparty: values.counterparty,
	amount: Number(values.amount),
	due_date: values.due_date || null,
	note: values.note || null
});

export const paymentSchema = (remaining: number) =>
	z.object({
		amount: amount.refine(
			(value) => Number(value) <= remaining,
			'Cannot be more than the remaining amount'
		),
		note: z.string().trim().max(1000, 'At most 1000 characters'),
		account_id: z.string()
	});

export const DIRECTIONS: Record<
	DebtDirection,
	{ label: string; owner: string; accountHint: string; paymentHint: string }
> = {
	PAYABLE: {
		label: 'I owe',
		owner: 'You owe',
		accountHint: 'Account that received the money (optional)',
		paymentHint: 'Account the payment comes from (optional)'
	},
	RECEIVABLE: {
		label: 'Owed to me',
		owner: 'Owes you',
		accountHint: 'Account the money came from (optional)',
		paymentHint: 'Account that received the payment (optional)'
	}
};

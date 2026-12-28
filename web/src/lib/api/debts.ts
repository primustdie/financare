import { request } from './client.js';

export type DebtDirection = 'PAYABLE' | 'RECEIVABLE';

export type Debt = {
	id: string;
	direction: DebtDirection;
	counterparty: string;
	amount: number;
	paid_amount: number;
	remaining_amount: number;
	status: 'OPEN' | 'PAID';
	is_overdue: boolean;
	incurred_at: string;
	due_date: string | null;
	note: string | null;
	transaction_id: string | null;
	created_at: string;
};

export type DebtPayment = {
	id: string;
	amount: number;
	paid_at: string;
	note: string | null;
	transaction_id: string | null;
};

export type DebtDetail = Debt & { payments: DebtPayment[] };

export type DebtSummary = {
	payable_remaining: number;
	receivable_remaining: number;
	overdue_count: number;
};

export type DebtList = { summary: DebtSummary; debts: Debt[] };

export type DebtCreate = {
	direction: DebtDirection;
	counterparty: string;
	amount: number;
	due_date: string | null;
	note: string | null;
	account_id?: string;
};

export type DebtUpdate = {
	counterparty: string;
	amount: number;
	due_date: string | null;
	note: string | null;
};

export type PaymentInput = {
	amount: number;
	note: string | null;
	account_id?: string;
};

export const listDebts = () => request<DebtList>('/debts');

export const getDebt = (id: string) => request<DebtDetail>(`/debts/${id}`);

export const createDebt = (input: DebtCreate) =>
	request<Debt>('/debts', { method: 'POST', body: input });

export const updateDebt = ({ id, input }: { id: string; input: DebtUpdate }) =>
	request<Debt>(`/debts/${id}`, { method: 'PATCH', body: input });

export const deleteDebt = (id: string) => request<void>(`/debts/${id}`, { method: 'DELETE' });

export const addDebtPayment = ({ id, input }: { id: string; input: PaymentInput }) =>
	request<Debt>(`/debts/${id}/payments`, { method: 'POST', body: input });

export const deleteDebtPayment = ({ id, paymentId }: { id: string; paymentId: string }) =>
	request<Debt>(`/debts/${id}/payments/${paymentId}`, { method: 'DELETE' });

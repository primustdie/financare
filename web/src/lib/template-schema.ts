import type { Template, TemplateInput } from '#lib/api/templates.js';
import { checkItems, fromApiItems, itemDraft, toItemInputs } from '#lib/transaction-items.js';
import z from 'zod';

export const templateSchema = z
	.object({
		name: z.string().trim().min(1, 'Template name is required').max(50, 'At most 50 characters'),
		type: z.enum(['INCOME', 'OUTCOME', 'TRANSFER']),
		transaction_name: z
			.string()
			.trim()
			.min(1, 'Transaction name is required')
			.max(100, 'At most 100 characters'),
		amount: z.string().regex(/^\d*$/, 'Numbers only'),
		account_id: z.string(),
		to_account_id: z.string(),
		category_id: z.string(),
		location: z.string().trim().max(255, 'At most 255 characters'),
		note: z.string().trim().max(1000, 'At most 1000 characters'),
		tags: z.array(z.string()),
		items: z.array(itemDraft).max(100, 'At most 100 items')
	})
	.superRefine((values, ctx) => {
		if (values.type !== 'TRANSFER') checkItems({ items: values.items, ctx });
		if (values.amount && Number(values.amount) <= 0) {
			ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Must be more than 0' });
		}
		if (
			values.type === 'TRANSFER' &&
			values.account_id &&
			values.to_account_id === values.account_id
		) {
			ctx.addIssue({
				code: 'custom',
				path: ['to_account_id'],
				message: 'Destination must be different'
			});
		}
	});

export type TemplateValues = z.infer<typeof templateSchema>;

export const templateDefaults = (template?: Template): TemplateValues => ({
	name: template?.name ?? '',
	type: template?.type ?? 'OUTCOME',
	transaction_name: template?.transaction_name ?? '',
	amount: template?.amount ? String(template.amount) : '',
	account_id: template?.account_id ?? '',
	to_account_id: template?.to_account_id ?? '',
	category_id: template?.category_id ?? '',
	location: template?.location ?? '',
	note: template?.note ?? '',
	tags: template ? [...template.tags] : [],
	items: template ? fromApiItems(template.items) : []
});

export const toTemplateInput = (values: TemplateValues): TemplateInput => {
	const isTransfer = values.type === 'TRANSFER';
	return {
		name: values.name,
		type: values.type,
		transaction_name: values.transaction_name,
		amount: values.amount ? Number(values.amount) : null,
		account_id: values.account_id || null,
		to_account_id: isTransfer && values.to_account_id ? values.to_account_id : null,
		category_id: !isTransfer && values.category_id ? values.category_id : null,
		location: values.location || null,
		note: values.note || null,
		tags: values.tags,
		items: isTransfer ? [] : toItemInputs({ items: values.items })
	};
};

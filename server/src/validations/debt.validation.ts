import z from "zod";
import { MAX_AMOUNT, id, instant } from "./transaction.validation.js";

const counterparty = z.string().trim().min(1, "counterparty is required").max(100);
const amount = z
  .number()
  .int("amount must be an integer")
  .min(1)
  .max(MAX_AMOUNT);
const note = z.string().trim().max(1000).nullable();
const direction = z.enum(["PAYABLE", "RECEIVABLE"]);

export class DebtValidation {
  static CREATE = z
    .object({
      direction,
      counterparty,
      amount,
      incurred_at: instant.optional(),
      due_date: z.iso.date().nullable().optional(),
      note: note.optional(),
      account_id: id.optional(),
    })
    .strict();

  static UPDATE = z
    .object({
      counterparty: counterparty.optional(),
      amount: amount.optional(),
      incurred_at: instant.optional(),
      due_date: z.iso.date().nullable().optional(),
      note: note.optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
      message: "at least one field is required",
    });

  static LIST_QUERY = z
    .object({
      direction: z.enum(["PAYABLE", "RECEIVABLE", "ALL"]).default("ALL"),
      status: z.enum(["OPEN", "PAID", "ALL"]).default("ALL"),
    })
    .strict();

  static PAYMENT = z
    .object({
      amount,
      paid_at: instant.optional(),
      note: note.optional(),
      account_id: id.optional(),
    })
    .strict();

  static PARAMS = z.object({ id: id });

  static PAYMENT_PARAMS = z.object({ id: id, paymentId: id });
}

export type CreateDebtInput = z.infer<typeof DebtValidation.CREATE>;
export type UpdateDebtInput = z.infer<typeof DebtValidation.UPDATE>;
export type ListDebtsQuery = z.infer<typeof DebtValidation.LIST_QUERY>;
export type PaymentInput = z.infer<typeof DebtValidation.PAYMENT>;

import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { debtPayments, debts } from "../../db/schema/debts.js";
import { transactions } from "../../db/schema/transactions.js";
import { DEBT_MESSAGE } from "../../constants/response.message.js";
import { ApiError } from "../../utils/api.error.util.js";
import {
  assertNotFuture,
  findOwnedDebt,
  isPaid,
  transactionNames,
} from "../../utils/debt.util.js";
import { createInTx } from "../transaction/transaction.create.service.js";
import { PaymentInput } from "../../validations/debt.validation.js";

export const addPayment = async ({
  userId,
  debtId,
  input,
}: {
  userId: string;
  debtId: string;
  input: PaymentInput;
}) => {
  if (input.paid_at) assertNotFuture(input.paid_at);

  await db.transaction(async (tx) => {
    await tx
      .select({ id: debts.id })
      .from(debts)
      .where(and(eq(debts.id, debtId), eq(debts.userId, userId)))
      .for("update");

    const debt = await findOwnedDebt(userId, debtId, tx);

    if (isPaid(debt)) throw ApiError.businessRule(DEBT_MESSAGE.ALREADY_PAID);
    if (input.amount > debt.amount - debt.paidAmount) {
      throw ApiError.businessRule(DEBT_MESSAGE.PAYMENT_EXCEEDS_REMAINING);
    }

    let transactionId: string | null = null;
    if (input.account_id) {
      const created = await createInTx(tx, userId, {
        type: debt.direction === "PAYABLE" ? "OUTCOME" : "INCOME",
        name: transactionNames.payment(debt.direction, debt.counterparty),
        amount: input.amount,
        ...(input.paid_at && { date: input.paid_at }),
        account_id: input.account_id,
        note: input.note ?? null,
        tags: ["debt"],
      });
      transactionId = created.transaction.id;
    }

    await tx.insert(debtPayments).values({
      debtId,
      transactionId,
      amount: input.amount,
      ...(input.paid_at && { paidAt: input.paid_at }),
      note: input.note ?? null,
    });
  });

  return findOwnedDebt(userId, debtId);
};

export const deletePayment = async ({
  userId,
  debtId,
  paymentId,
}: {
  userId: string;
  debtId: string;
  paymentId: string;
}) => {
  await db.transaction(async (tx) => {
    await findOwnedDebt(userId, debtId, tx);

    const [payment] = await tx
      .select({ transactionId: debtPayments.transactionId })
      .from(debtPayments)
      .where(
        and(eq(debtPayments.id, paymentId), eq(debtPayments.debtId, debtId)),
      );
    if (!payment) throw ApiError.notFound(DEBT_MESSAGE.PAYMENT_NOT_FOUND);

    if (payment.transactionId) {
      await tx
        .update(transactions)
        .set({ deletedAt: sql`now()` })
        .where(
          and(
            eq(transactions.id, payment.transactionId),
            eq(transactions.userId, userId),
            isNull(transactions.deletedAt),
          ),
        );
    }

    await tx.delete(debtPayments).where(eq(debtPayments.id, paymentId));
  });

  return findOwnedDebt(userId, debtId);
};

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { debtPayments, debts } from "../../db/schema/debts.js";
import { transactions } from "../../db/schema/transactions.js";
import { findOwnedDebt } from "../../utils/debt.util.js";

export const deleteDebt = async ({
  userId,
  debtId,
}: {
  userId: string;
  debtId: string;
}) => {
  await db.transaction(async (tx) => {
    const debt = await findOwnedDebt(userId, debtId, tx);

    const payments = await tx
      .select({ transactionId: debtPayments.transactionId })
      .from(debtPayments)
      .where(eq(debtPayments.debtId, debtId));

    const linked = [
      debt.transactionId,
      ...payments.map((payment) => payment.transactionId),
    ].filter((value): value is string => value !== null);

    if (linked.length > 0) {
      await tx
        .update(transactions)
        .set({ deletedAt: sql`now()` })
        .where(
          and(
            inArray(transactions.id, linked),
            eq(transactions.userId, userId),
            isNull(transactions.deletedAt),
          ),
        );
    }

    await tx
      .delete(debts)
      .where(and(eq(debts.id, debtId), eq(debts.userId, userId)));
  });
};

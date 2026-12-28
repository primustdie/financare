import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { debts } from "../../db/schema/debts.js";
import { DEBT_MESSAGE } from "../../constants/response.message.js";
import { ApiError } from "../../utils/api.error.util.js";
import { assertNotFuture, findOwnedDebt } from "../../utils/debt.util.js";
import { UpdateDebtInput } from "../../validations/debt.validation.js";

export const updateDebt = async ({
  userId,
  debtId,
  input,
}: {
  userId: string;
  debtId: string;
  input: UpdateDebtInput;
}) => {
  if (input.incurred_at) assertNotFuture(input.incurred_at);

  await db.transaction(async (tx) => {
    await tx
      .select({ id: debts.id })
      .from(debts)
      .where(and(eq(debts.id, debtId), eq(debts.userId, userId)))
      .for("update");

    const current = await findOwnedDebt(userId, debtId, tx);

    if (input.amount !== undefined && input.amount < current.paidAmount) {
      throw ApiError.businessRule(DEBT_MESSAGE.AMOUNT_BELOW_PAID);
    }

    await tx
      .update(debts)
      .set({
        ...(input.counterparty !== undefined && {
          counterparty: input.counterparty,
        }),
        ...(input.amount !== undefined && { amount: input.amount }),
        ...(input.incurred_at !== undefined && { incurredAt: input.incurred_at }),
        ...(input.due_date !== undefined && { dueDate: input.due_date }),
        ...(input.note !== undefined && { note: input.note }),
      })
      .where(eq(debts.id, debtId));
  });

  return findOwnedDebt(userId, debtId);
};

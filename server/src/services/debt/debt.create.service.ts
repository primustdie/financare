import { db } from "../../db/index.js";
import { debts } from "../../db/schema/debts.js";
import { createInTx } from "../transaction/transaction.create.service.js";
import {
  assertNotFuture,
  findOwnedDebt,
  transactionNames,
} from "../../utils/debt.util.js";
import { CreateDebtInput } from "../../validations/debt.validation.js";

export const createDebt = async ({
  userId,
  input,
}: {
  userId: string;
  input: CreateDebtInput;
}) => {
  if (input.incurred_at) assertNotFuture(input.incurred_at);

  const id = await db.transaction(async (tx) => {
    let transactionId: string | null = null;

    if (input.account_id) {
      const created = await createInTx(tx, userId, {
        type: input.direction === "PAYABLE" ? "INCOME" : "OUTCOME",
        name: transactionNames.principal(input.direction, input.counterparty),
        amount: input.amount,
        ...(input.incurred_at && { date: input.incurred_at }),
        account_id: input.account_id,
        note: input.note ?? null,
        tags: ["debt"],
      });
      transactionId = created.transaction.id;
    }

    const [row] = await tx
      .insert(debts)
      .values({
        userId,
        transactionId,
        direction: input.direction,
        counterparty: input.counterparty,
        amount: input.amount,
        ...(input.incurred_at && { incurredAt: input.incurred_at }),
        dueDate: input.due_date ?? null,
        note: input.note ?? null,
      })
      .returning({ id: debts.id });

    return row!.id;
  });

  return findOwnedDebt(userId, id);
};

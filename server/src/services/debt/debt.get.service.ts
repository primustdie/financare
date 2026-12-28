import { db } from "../../db/index.js";
import { findOwnedDebt, loadPayments } from "../../utils/debt.util.js";

export const getDebt = async ({
  userId,
  debtId,
}: {
  userId: string;
  debtId: string;
}) => {
  const debt = await findOwnedDebt(userId, debtId);
  const payments = await loadPayments(db, debtId);
  return { debt, payments };
};

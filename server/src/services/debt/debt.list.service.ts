import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { debts } from "../../db/schema/debts.js";
import {
  debtColumns,
  isOverdue,
  isPaid,
  type DebtRow,
} from "../../utils/debt.util.js";
import { ListDebtsQuery } from "../../validations/debt.validation.js";

const compareOpen = (a: DebtRow, b: DebtRow) => {
  if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
    return a.dueDate < b.dueDate ? -1 : 1;
  }
  if (a.dueDate && !b.dueDate) return -1;
  if (!a.dueDate && b.dueDate) return 1;
  return b.createdAt.getTime() - a.createdAt.getTime();
};

const order = (a: DebtRow, b: DebtRow) => {
  const aPaid = isPaid(a);
  const bPaid = isPaid(b);
  if (aPaid !== bPaid) return aPaid ? 1 : -1;
  if (aPaid) return b.incurredAt.getTime() - a.incurredAt.getTime();
  return compareOpen(a, b);
};

export const listDebts = async ({
  userId,
  query,
}: {
  userId: string;
  query: ListDebtsQuery;
}) => {
  const rows = await db
    .select(debtColumns)
    .from(debts)
    .where(eq(debts.userId, userId));

  const open = rows.filter((row) => !isPaid(row));
  const remainingOf = (direction: DebtRow["direction"]) =>
    open
      .filter((row) => row.direction === direction)
      .reduce((sum, row) => sum + (row.amount - row.paidAmount), 0);

  const summary = {
    payable_remaining: remainingOf("PAYABLE"),
    receivable_remaining: remainingOf("RECEIVABLE"),
    overdue_count: open.filter(isOverdue).length,
  };

  const filtered = rows
    .filter(
      (row) => query.direction === "ALL" || row.direction === query.direction,
    )
    .filter(
      (row) =>
        query.status === "ALL" ||
        (query.status === "PAID") === isPaid(row),
    )
    .sort(order);

  return { summary, debts: filtered };
};

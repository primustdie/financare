import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { debtPayments, debts } from "../db/schema/debts.js";
import { users } from "../db/schema/users.js";
import { DEBT_MESSAGE } from "../constants/response.message.js";
import { ApiError } from "./api.error.util.js";

export type DebtExecutor = Pick<typeof db, "select">;

export const CLOCK_SKEW_MS = 60_000;

export const debtColumns = {
  id: debts.id,
  direction: debts.direction,
  counterparty: debts.counterparty,
  amount: debts.amount,
  paidAmount: sql<number>`coalesce((
    select sum(${debtPayments.amount})
    from ${debtPayments}
    where ${debtPayments.debtId} = ${debts.id}
  ), 0)`.mapWith(Number),
  incurredAt: debts.incurredAt,
  dueDate: debts.dueDate,
  note: debts.note,
  transactionId: debts.transactionId,
  createdAt: debts.createdAt,
  today: sql<string>`(now() at time zone (
    select ${users.timezone} from ${users} where ${users.id} = ${debts.userId}
  ))::date::text`,
};

export type DebtRow = {
  id: string;
  direction: "PAYABLE" | "RECEIVABLE";
  counterparty: string;
  amount: number;
  paidAmount: number;
  incurredAt: Date;
  dueDate: string | null;
  note: string | null;
  transactionId: string | null;
  createdAt: Date;
  today: string;
};

export type PaymentRow = {
  id: string;
  amount: number;
  paidAt: Date;
  note: string | null;
  transactionId: string | null;
};

export const isPaid = (row: Pick<DebtRow, "amount" | "paidAmount">) =>
  row.paidAmount >= row.amount;

export const isOverdue = (row: DebtRow) =>
  !isPaid(row) && row.dueDate !== null && row.dueDate < row.today;

export const toDebtResponse = (row: DebtRow) => ({
  id: row.id,
  direction: row.direction,
  counterparty: row.counterparty,
  amount: row.amount,
  paid_amount: row.paidAmount,
  remaining_amount: Math.max(row.amount - row.paidAmount, 0),
  status: isPaid(row) ? ("PAID" as const) : ("OPEN" as const),
  is_overdue: isOverdue(row),
  incurred_at: row.incurredAt.toISOString(),
  due_date: row.dueDate,
  note: row.note,
  transaction_id: row.transactionId,
  created_at: row.createdAt.toISOString(),
});

export const toPaymentResponse = (row: PaymentRow) => ({
  id: row.id,
  amount: row.amount,
  paid_at: row.paidAt.toISOString(),
  note: row.note,
  transaction_id: row.transactionId,
});

export const findOwnedDebt = async (
  userId: string,
  debtId: string,
  executor: DebtExecutor = db,
) => {
  const [row] = await executor
    .select(debtColumns)
    .from(debts)
    .where(and(eq(debts.id, debtId), eq(debts.userId, userId)));

  if (!row) throw ApiError.notFound(DEBT_MESSAGE.NOT_FOUND);
  return row;
};

export const loadPayments = (executor: DebtExecutor, debtId: string) =>
  executor
    .select({
      id: debtPayments.id,
      amount: debtPayments.amount,
      paidAt: debtPayments.paidAt,
      note: debtPayments.note,
      transactionId: debtPayments.transactionId,
    })
    .from(debtPayments)
    .where(eq(debtPayments.debtId, debtId))
    .orderBy(
      desc(debtPayments.paidAt),
      asc(sql`length(${debtPayments.id})`),
      desc(debtPayments.id),
    );

export const assertNotFuture = (date: Date) => {
  if (date.getTime() > Date.now() + CLOCK_SKEW_MS) {
    throw ApiError.businessRule(DEBT_MESSAGE.FUTURE_DATE);
  }
};

export const transactionNames = {
  principal: (direction: "PAYABLE" | "RECEIVABLE", counterparty: string) =>
    `${direction === "PAYABLE" ? "Borrowed from" : "Lent to"} ${counterparty}`.slice(
      0,
      100,
    ),
  payment: (direction: "PAYABLE" | "RECEIVABLE", counterparty: string) =>
    `${direction === "PAYABLE" ? "Debt payment to" : "Repayment from"} ${counterparty}`.slice(
      0,
      100,
    ),
};

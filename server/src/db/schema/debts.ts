import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  pgEnum,
  pgSequence,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { transactions } from "./transactions.js";

export const debtDirectionEnum = pgEnum("debt_direction", [
  "PAYABLE",
  "RECEIVABLE",
]);

export const debtIdSeq = pgSequence("debt_id_seq");
export const debtPaymentIdSeq = pgSequence("debt_payment_id_seq");

export const debts = pgTable(
  "debt",
  {
    id: varchar("id", { length: 20 })
      .primaryKey()
      .default(sql`prefixed_id('DEBT', nextval('debt_id_seq'))`),
    userId: varchar("user_id", { length: 20 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    transactionId: varchar("transaction_id", { length: 20 }).references(
      () => transactions.id,
      { onDelete: "set null" },
    ),
    direction: debtDirectionEnum("direction").notNull(),
    counterparty: varchar("counterparty", { length: 100 }).notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    incurredAt: timestamp("incurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    dueDate: date("due_date", { mode: "string" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("debt_id_format", sql`${t.id} ~ '^DEBT[0-9]{3,}$'`),
    check(
      "debt_amount_range",
      sql`${t.amount} > 0 AND ${t.amount} <= 999999999999`,
    ),
    index("debt_user_direction_idx").on(t.userId, t.direction),
    index("debt_user_due_date_idx").on(t.userId, t.dueDate),
  ],
);

export const debtPayments = pgTable(
  "debt_payment",
  {
    id: varchar("id", { length: 20 })
      .primaryKey()
      .default(sql`prefixed_id('DPAY', nextval('debt_payment_id_seq'))`),
    debtId: varchar("debt_id", { length: 20 })
      .notNull()
      .references(() => debts.id, { onDelete: "cascade" }),
    transactionId: varchar("transaction_id", { length: 20 }).references(
      () => transactions.id,
      { onDelete: "set null" },
    ),
    amount: bigint("amount", { mode: "number" }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("debt_payment_id_format", sql`${t.id} ~ '^DPAY[0-9]{3,}$'`),
    check(
      "debt_payment_amount_range",
      sql`${t.amount} > 0 AND ${t.amount} <= 999999999999`,
    ),
    index("debt_payment_debt_paid_idx").on(t.debtId, t.paidAt.desc()),
  ],
);

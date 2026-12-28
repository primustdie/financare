import { afterAll, describe, expect, it } from "bun:test";
import { createUser, deleteUsers, startServer } from "../helpers.js";

const server = startServer();
const emails: string[] = [];

const newUser = async () => {
  const user = await createUser(server);
  emails.push(user.email);
  return user;
};

type User = Awaited<ReturnType<typeof newUser>>;

const call = (
  method: string,
  path: string,
  user: User | undefined,
  body?: unknown,
) =>
  server.request({
    method,
    path,
    body,
    headers: user ? { authorization: `Bearer ${user.accessToken}` } : {},
  });

const createAccount = async (user: User, body: Record<string, unknown> = {}) => {
  const res = await call("POST", "/accounts", user, {
    name: `Account ${crypto.randomUUID().slice(0, 8)}`,
    type: "BANK",
    initial_balance: 1_000_000,
    ...body,
  });
  return (await res.json()).data as Record<string, any>;
};

const createDebt = async (user: User, body: Record<string, unknown> = {}) => {
  const res = await call("POST", "/debts", user, {
    direction: "PAYABLE",
    counterparty: "Budi",
    amount: 500_000,
    ...body,
  });
  return { res, json: await res.json() };
};

const balanceOf = async (user: User, accountId: string) => {
  const res = await call("GET", `/accounts/${accountId}`, user);
  return (await res.json()).data.current_balance as number;
};

const transactionOf = async (user: User, id: string) => {
  const res = await call("GET", `/transactions/${id}`, user);
  return { status: res.status, json: await res.json() };
};

afterAll(async () => {
  try {
    await deleteUsers(emails);
  } finally {
    server.close();
  }
});

describe("POST /debts", () => {
  it("201: creates a payable debt without touching any account", async () => {
    const user = await newUser();

    const { res, json } = await createDebt(user, {
      note: "  rent shortfall  ",
      due_date: "2099-01-31",
    });

    expect(res.status).toBe(201);
    expect(json.data).toEqual({
      id: expect.stringMatching(/^DEBT\d{3,}$/),
      direction: "PAYABLE",
      counterparty: "Budi",
      amount: 500_000,
      paid_amount: 0,
      remaining_amount: 500_000,
      status: "OPEN",
      is_overdue: false,
      incurred_at: expect.any(String),
      due_date: "2099-01-31",
      note: "rent shortfall",
      transaction_id: null,
      created_at: expect.any(String),
    });
  });

  it("201: borrowing into an account records an income transaction", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const { res, json } = await createDebt(user, {
      direction: "PAYABLE",
      account_id: account.id,
    });

    expect(res.status).toBe(201);
    expect(json.data.transaction_id).toMatch(/^TRANS\d{3,}$/);
    expect(await balanceOf(user, account.id)).toBe(1_500_000);

    const transaction = await transactionOf(user, json.data.transaction_id);
    expect(transaction.json.data.type).toBe("INCOME");
    expect(transaction.json.data.name).toBe("Borrowed from Budi");
    expect(transaction.json.data.tags).toEqual(["debt"]);
  });

  it("201: lending from an account records an outcome transaction", async () => {
    const user = await newUser();
    const account = await createAccount(user);

    const { res, json } = await createDebt(user, {
      direction: "RECEIVABLE",
      counterparty: "Sari",
      account_id: account.id,
    });

    expect(res.status).toBe(201);
    expect(await balanceOf(user, account.id)).toBe(500_000);

    const transaction = await transactionOf(user, json.data.transaction_id);
    expect(transaction.json.data.type).toBe("OUTCOME");
    expect(transaction.json.data.name).toBe("Lent to Sari");
  });

  it("404: an account of another user is rejected and nothing is created", async () => {
    const user = await newUser();
    const other = await newUser();
    const account = await createAccount(other);

    const { res } = await createDebt(user, { account_id: account.id });
    const list = await (await call("GET", "/debts", user)).json();

    expect(res.status).toBe(404);
    expect(list.data.debts).toEqual([]);
  });

  it("422: an archived account is rejected", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    await call("POST", `/accounts/${account.id}/archive`, user);

    const { res } = await createDebt(user, { account_id: account.id });

    expect(res.status).toBe(422);
  });

  it("422: a future incurred_at is rejected", async () => {
    const user = await newUser();

    const { res } = await createDebt(user, {
      incurred_at: new Date(Date.now() + 86_400_000).toISOString(),
    });

    expect(res.status).toBe(422);
  });

  it("400: rejects invalid input", async () => {
    const user = await newUser();

    for (const body of [
      { direction: "OTHER" },
      { counterparty: "   " },
      { amount: 0 },
      { amount: 10.5 },
      { amount: 1_000_000_000_000 },
      { due_date: "31-01-2099" },
      { unknown_field: true },
    ]) {
      const { res } = await createDebt(user, body);
      expect(res.status).toBe(400);
    }
  });

  it("401: requires authentication", async () => {
    const res = await call("POST", "/debts", undefined, {
      direction: "PAYABLE",
      counterparty: "Budi",
      amount: 1000,
    });

    expect(res.status).toBe(401);
  });
});

describe("GET /debts", () => {
  it("200: summarises what is owed and what is due", async () => {
    const user = await newUser();
    await createDebt(user, { direction: "PAYABLE", amount: 300_000 });
    await createDebt(user, {
      direction: "PAYABLE",
      amount: 200_000,
      due_date: "2020-01-01",
    });
    await createDebt(user, { direction: "RECEIVABLE", amount: 700_000 });

    const res = await call("GET", "/debts", user);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.summary).toEqual({
      payable_remaining: 500_000,
      receivable_remaining: 700_000,
      overdue_count: 1,
    });
    expect(json.data.debts).toHaveLength(3);
  });

  it("200: orders open debts by due date and puts paid debts last", async () => {
    const user = await newUser();
    const later = (await createDebt(user, { counterparty: "Later", due_date: "2099-06-01" })).json.data;
    const sooner = (await createDebt(user, { counterparty: "Sooner", due_date: "2099-01-01" })).json.data;
    const undated = (await createDebt(user, { counterparty: "Undated" })).json.data;
    const settled = (await createDebt(user, { counterparty: "Settled", amount: 1000 })).json.data;
    await call("POST", `/debts/${settled.id}/payments`, user, { amount: 1000 });

    const json = await (await call("GET", "/debts", user)).json();

    expect(json.data.debts.map((d: any) => d.id)).toEqual([
      sooner.id,
      later.id,
      undated.id,
      settled.id,
    ]);
  });

  it("200: filters by direction and status", async () => {
    const user = await newUser();
    const payable = (await createDebt(user, { direction: "PAYABLE", amount: 1000 })).json.data;
    const receivable = (await createDebt(user, { direction: "RECEIVABLE" })).json.data;
    await call("POST", `/debts/${payable.id}/payments`, user, { amount: 1000 });

    const byDirection = await (
      await call("GET", "/debts?direction=RECEIVABLE", user)
    ).json();
    const paid = await (await call("GET", "/debts?status=PAID", user)).json();
    const open = await (await call("GET", "/debts?status=OPEN", user)).json();

    expect(byDirection.data.debts.map((d: any) => d.id)).toEqual([receivable.id]);
    expect(paid.data.debts.map((d: any) => d.id)).toEqual([payable.id]);
    expect(open.data.debts.map((d: any) => d.id)).toEqual([receivable.id]);
    expect(paid.data.summary.payable_remaining).toBe(0);
  });

  it("200: does not list debts of another user", async () => {
    const user = await newUser();
    const other = await newUser();
    await createDebt(other);

    const json = await (await call("GET", "/debts", user)).json();

    expect(json.data.debts).toEqual([]);
    expect(json.data.summary.payable_remaining).toBe(0);
  });

  it("400: rejects an invalid filter", async () => {
    const user = await newUser();

    const res = await call("GET", "/debts?status=LATE", user);

    expect(res.status).toBe(400);
  });
});

describe("GET /debts/:id", () => {
  it("200: returns the debt with its payments, newest first", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 100_000,
      paid_at: "2026-01-10T00:00:00.000Z",
    });
    await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 50_000,
      paid_at: "2026-02-10T00:00:00.000Z",
      note: "second",
    });

    const res = await call("GET", `/debts/${debt.id}`, user);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.paid_amount).toBe(150_000);
    expect(json.data.remaining_amount).toBe(350_000);
    expect(json.data.payments).toEqual([
      {
        id: expect.stringMatching(/^DPAY\d{3,}$/),
        amount: 50_000,
        paid_at: "2026-02-10T00:00:00.000Z",
        note: "second",
        transaction_id: null,
      },
      {
        id: expect.stringMatching(/^DPAY\d{3,}$/),
        amount: 100_000,
        paid_at: "2026-01-10T00:00:00.000Z",
        note: null,
        transaction_id: null,
      },
    ]);
  });

  it("404: a debt of another user is not found", async () => {
    const user = await newUser();
    const other = await newUser();
    const debt = (await createDebt(other)).json.data;

    const res = await call("GET", `/debts/${debt.id}`, user);

    expect(res.status).toBe(404);
  });
});

describe("PATCH /debts/:id", () => {
  it("200: updates the editable fields and clears the due date", async () => {
    const user = await newUser();
    const debt = (await createDebt(user, { due_date: "2099-01-01" })).json.data;

    const res = await call("PATCH", `/debts/${debt.id}`, user, {
      counterparty: "Budi Santoso",
      amount: 750_000,
      due_date: null,
      note: "updated",
    });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.counterparty).toBe("Budi Santoso");
    expect(json.data.amount).toBe(750_000);
    expect(json.data.remaining_amount).toBe(750_000);
    expect(json.data.due_date).toBeNull();
    expect(json.data.note).toBe("updated");
  });

  it("422: the amount cannot drop below what was already paid", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, { amount: 300_000 });

    const tooLow = await call("PATCH", `/debts/${debt.id}`, user, {
      amount: 299_999,
    });
    const exact = await call("PATCH", `/debts/${debt.id}`, user, {
      amount: 300_000,
    });

    expect(tooLow.status).toBe(422);
    expect((await exact.json()).data.status).toBe("PAID");
  });

  it("400: rejects an empty body and the direction field", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;

    const empty = await call("PATCH", `/debts/${debt.id}`, user, {});
    const direction = await call("PATCH", `/debts/${debt.id}`, user, {
      direction: "RECEIVABLE",
    });

    expect(empty.status).toBe(400);
    expect(direction.status).toBe(400);
  });

  it("404: a debt of another user cannot be changed", async () => {
    const user = await newUser();
    const other = await newUser();
    const debt = (await createDebt(other)).json.data;

    const res = await call("PATCH", `/debts/${debt.id}`, user, { amount: 1 });

    expect(res.status).toBe(404);
  });
});

describe("POST /debts/:id/payments", () => {
  it("201: a partial payment lowers the remaining amount", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 200_000,
    });
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.paid_amount).toBe(200_000);
    expect(json.data.remaining_amount).toBe(300_000);
    expect(json.data.status).toBe("OPEN");
  });

  it("201: paying the full remainder settles the debt and clears overdue", async () => {
    const user = await newUser();
    const debt = (await createDebt(user, { due_date: "2020-01-01" })).json.data;
    expect(debt.is_overdue).toBe(true);

    await call("POST", `/debts/${debt.id}/payments`, user, { amount: 200_000 });
    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 300_000,
    });
    const json = await res.json();

    expect(json.data.status).toBe("PAID");
    expect(json.data.remaining_amount).toBe(0);
    expect(json.data.is_overdue).toBe(false);
  });

  it("201: paying a payable debt from an account records an outcome", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const debt = (await createDebt(user, { direction: "PAYABLE" })).json.data;

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 200_000,
      account_id: account.id,
    });

    expect(res.status).toBe(201);
    expect(await balanceOf(user, account.id)).toBe(800_000);

    const detail = await (await call("GET", `/debts/${debt.id}`, user)).json();
    const transaction = await transactionOf(
      user,
      detail.data.payments[0].transaction_id,
    );
    expect(transaction.json.data.type).toBe("OUTCOME");
    expect(transaction.json.data.name).toBe("Debt payment to Budi");
  });

  it("201: receiving a repayment on a receivable debt records an income", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const debt = (
      await createDebt(user, { direction: "RECEIVABLE", counterparty: "Sari" })
    ).json.data;

    await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 500_000,
      account_id: account.id,
    });

    expect(await balanceOf(user, account.id)).toBe(1_500_000);
    const detail = await (await call("GET", `/debts/${debt.id}`, user)).json();
    const transaction = await transactionOf(
      user,
      detail.data.payments[0].transaction_id,
    );
    expect(transaction.json.data.type).toBe("INCOME");
    expect(transaction.json.data.name).toBe("Repayment from Sari");
  });

  it("422: a payment above the remaining amount is rejected", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, { amount: 400_000 });

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 100_001,
    });

    expect(res.status).toBe(422);
  });

  it("422: a settled debt accepts no more payments", async () => {
    const user = await newUser();
    const debt = (await createDebt(user, { amount: 1000 })).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, { amount: 1000 });

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 1,
    });

    expect(res.status).toBe(422);
  });

  it("422: a future paid_at is rejected", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 1000,
      paid_at: new Date(Date.now() + 86_400_000).toISOString(),
    });

    expect(res.status).toBe(422);
  });

  it("201: two concurrent payments cannot overpay the debt", async () => {
    const user = await newUser();
    const debt = (await createDebt(user, { amount: 1000 })).json.data;

    const results = await Promise.all([
      call("POST", `/debts/${debt.id}/payments`, user, { amount: 800 }),
      call("POST", `/debts/${debt.id}/payments`, user, { amount: 800 }),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 422]);
    const detail = await (await call("GET", `/debts/${debt.id}`, user)).json();
    expect(detail.data.paid_amount).toBe(800);
  });

  it("404: a debt of another user accepts no payment", async () => {
    const user = await newUser();
    const other = await newUser();
    const debt = (await createDebt(other)).json.data;

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 1000,
    });

    expect(res.status).toBe(404);
  });

  it("404: a failed account lookup records no payment", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;

    const res = await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 1000,
      account_id: "ACC999999",
    });
    const detail = await (await call("GET", `/debts/${debt.id}`, user)).json();

    expect(res.status).toBe(404);
    expect(detail.data.payments).toEqual([]);
  });
});

describe("DELETE /debts/:id/payments/:paymentId", () => {
  it("200: removes the payment and moves its transaction to the trash", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const debt = (await createDebt(user)).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 200_000,
      account_id: account.id,
    });
    const detail = await (await call("GET", `/debts/${debt.id}`, user)).json();
    const payment = detail.data.payments[0];

    const res = await call(
      "DELETE",
      `/debts/${debt.id}/payments/${payment.id}`,
      user,
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.paid_amount).toBe(0);
    expect(json.data.status).toBe("OPEN");
    expect(await balanceOf(user, account.id)).toBe(1_000_000);
    expect((await transactionOf(user, payment.transaction_id)).status).toBe(404);
  });

  it("404: an unknown payment is not found", async () => {
    const user = await newUser();
    const debt = (await createDebt(user)).json.data;

    const res = await call(
      "DELETE",
      `/debts/${debt.id}/payments/DPAY999999`,
      user,
    );

    expect(res.status).toBe(404);
  });

  it("404: a payment cannot be removed through another user's debt", async () => {
    const user = await newUser();
    const other = await newUser();
    const debt = (await createDebt(other)).json.data;
    await call("POST", `/debts/${debt.id}/payments`, other, { amount: 1000 });
    const detail = await (await call("GET", `/debts/${debt.id}`, other)).json();

    const res = await call(
      "DELETE",
      `/debts/${debt.id}/payments/${detail.data.payments[0].id}`,
      user,
    );

    expect(res.status).toBe(404);
  });
});

describe("DELETE /debts/:id", () => {
  it("204: removes the debt with its payments and trashes the linked transactions", async () => {
    const user = await newUser();
    const account = await createAccount(user);
    const debt = (
      await createDebt(user, { direction: "PAYABLE", account_id: account.id })
    ).json.data;
    await call("POST", `/debts/${debt.id}/payments`, user, {
      amount: 200_000,
      account_id: account.id,
    });
    expect(await balanceOf(user, account.id)).toBe(1_300_000);

    const res = await call("DELETE", `/debts/${debt.id}`, user);

    expect(res.status).toBe(204);
    expect((await call("GET", `/debts/${debt.id}`, user)).status).toBe(404);
    expect(await balanceOf(user, account.id)).toBe(1_000_000);
    expect((await transactionOf(user, debt.transaction_id)).status).toBe(404);
  });

  it("404: a debt of another user cannot be deleted", async () => {
    const user = await newUser();
    const other = await newUser();
    const debt = (await createDebt(other)).json.data;

    const res = await call("DELETE", `/debts/${debt.id}`, user);

    expect(res.status).toBe(404);
    expect((await call("GET", `/debts/${debt.id}`, other)).status).toBe(200);
  });
});

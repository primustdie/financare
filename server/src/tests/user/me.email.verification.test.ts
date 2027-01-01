import { afterAll, afterEach, beforeAll, describe, expect, it } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema/users.js";
import { hashEmailCode } from "../../utils/token.util.js";
import { fakeDelivery } from "../delivery.fake.js";
import {
  createUser,
  deleteRateLimit,
  deleteUser,
  startServer,
} from "../helpers.js";

const server = startServer();
const emails: string[] = [];
const userIds: string[] = [];

const newUser = async () => {
  const user = await createUser(server);
  emails.push(user.email);
  userIds.push(user.userId);
  return user;
};

type User = Awaited<ReturnType<typeof newUser>>;

const call = (method: string, path: string, user: User | undefined, body?: unknown) =>
  server.request({
    method,
    path,
    body,
    headers: user ? { authorization: `Bearer ${user.accessToken}` } : {},
  });

const clearCooldown = (user: User) => deleteRateLimit(`email-code-min:${user.userId}`);

const requestCode = async (user: User) => {
  await clearCooldown(user);
  const before = fakeDelivery.mails.length;
  const res = await call("POST", "/me/email/verification", user);
  expect(res.status).toBe(200);
  const mail = fakeDelivery.mails[before]!;
  return mail.text.match(/\b(\d{6})\b/)![1]!;
};

const verify = (user: User, code: unknown) => call("POST", "/me/email/verify", user, { code });

const row = async (user: User) =>
  (await db.select().from(users).where(eq(users.id, user.userId)))[0]!;

beforeAll(() => fakeDelivery.install());
afterEach(() => fakeDelivery.reset());
afterAll(async () => {
  fakeDelivery.restore();
  try {
    for (const email of emails) await deleteUser(email);
    for (const id of userIds) {
      await deleteRateLimit(`email-code-min:${id}`);
      await deleteRateLimit(`email-code-hour:${id}`);
    }
  } finally {
    server.close();
  }
});

describe("POST /me/email/verification", () => {
  it("200: emails a 6 digit code and stores only its hash", async () => {
    const user = await newUser();

    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(200);
    expect(fakeDelivery.mails).toHaveLength(1);
    expect(fakeDelivery.mails[0]!.to).toBe(user.email);
    const code = fakeDelivery.mails[0]!.text.match(/\b(\d{6})\b/)![1]!;

    const stored = await row(user);
    expect(stored.emailCodeHash).toBe(hashEmailCode({ userId: user.userId, code }));
    expect(stored.emailCodeHash).not.toContain(code);
    expect(stored.emailCodeAttempts).toBe(0);
    const minutes = (stored.emailCodeExpiresAt!.getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);
  });

  it("401 without a token", async () => {
    const res = await call("POST", "/me/email/verification", undefined);
    expect(res.status).toBe(401);
  });

  it("429: a second request within a minute is refused with Retry-After", async () => {
    const user = await newUser();
    await call("POST", "/me/email/verification", user);

    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(fakeDelivery.mails).toHaveLength(1);
  });

  it("429: at most 5 codes an hour", async () => {
    const user = await newUser();
    for (let i = 0; i < 5; i++) await requestCode(user);

    await clearCooldown(user);
    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(429);
    expect(fakeDelivery.mails).toHaveLength(5);
  });

  it("a new code replaces the old one and resets the attempts", async () => {
    const user = await newUser();
    const first = await requestCode(user);
    await verify(user, first === "000000" ? "000001" : "000000");
    expect((await row(user)).emailCodeAttempts).toBe(1);

    const second = await requestCode(user);

    expect((await row(user)).emailCodeAttempts).toBe(0);
    if (first !== second) expect((await verify(user, first)).status).toBe(400);
    expect((await verify(user, second)).status).toBe(200);
  });

  it("422: an already verified email is not sent another code", async () => {
    const user = await newUser();
    await verify(user, await requestCode(user));

    await clearCooldown(user);
    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(422);
    expect(fakeDelivery.mails).toHaveLength(1);
  });

  it("503: the code is discarded when the email cannot be sent", async () => {
    const user = await newUser();
    fakeDelivery.mailFails = true;

    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(503);
    const stored = await row(user);
    expect(stored.emailCodeHash).toBeNull();
    expect(stored.emailCodeExpiresAt).toBeNull();
  });

  it("503: email is not configured", async () => {
    const user = await newUser();
    fakeDelivery.mailConfigured = false;

    const res = await call("POST", "/me/email/verification", user);

    expect(res.status).toBe(503);
    expect((await row(user)).emailCodeHash).toBeNull();
  });
});

describe("POST /me/email/verify", () => {
  it("200: verifies the email, clears the code, and returns the profile", async () => {
    const user = await newUser();
    const code = await requestCode(user);

    const res = await verify(user, code);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.email_verified).toBe(true);
    const stored = await row(user);
    expect(stored.emailVerifiedAt).not.toBeNull();
    expect(stored.emailCodeHash).toBeNull();
    expect(stored.emailCodeExpiresAt).toBeNull();

    const me = await (await call("GET", "/me", user)).json();
    expect(me.data.email_verified).toBe(true);
  });

  it("the code works once", async () => {
    const user = await newUser();
    const code = await requestCode(user);
    await verify(user, code);
    await db.update(users).set({ emailVerifiedAt: null }).where(eq(users.id, user.userId));

    const res = await verify(user, code);

    expect(res.status).toBe(400);
  });

  it("400: a wrong code is refused and counted", async () => {
    const user = await newUser();
    const code = await requestCode(user);
    const wrong = code === "123456" ? "654321" : "123456";

    const res = await verify(user, wrong);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.code).toBe("VALIDATION_ERROR");
    expect(json.errors.code).toHaveLength(1);
    const stored = await row(user);
    expect(stored.emailVerifiedAt).toBeNull();
    expect(stored.emailCodeAttempts).toBe(1);
  });

  it("400: the code is discarded after 5 wrong attempts, even if the next one is right", async () => {
    const user = await newUser();
    const code = await requestCode(user);
    const wrong = code === "123456" ? "654321" : "123456";

    for (let i = 0; i < 5; i++) expect((await verify(user, wrong)).status).toBe(400);

    const res = await verify(user, code);

    expect(res.status).toBe(400);
    const stored = await row(user);
    expect(stored.emailVerifiedAt).toBeNull();
    expect(stored.emailCodeHash).toBeNull();
  });

  it("400: an expired code is refused", async () => {
    const user = await newUser();
    const code = await requestCode(user);
    await db
      .update(users)
      .set({ emailCodeExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(users.id, user.userId));

    const res = await verify(user, code);

    expect(res.status).toBe(400);
    expect((await row(user)).emailVerifiedAt).toBeNull();
  });

  it("400: there is no code to verify when none was requested", async () => {
    const user = await newUser();

    const res = await verify(user, "123456");

    expect(res.status).toBe(400);
  });

  it("400: the refusal is identical for wrong, expired, and missing codes", async () => {
    const missing = await newUser();
    const wrong = await newUser();
    const expired = await newUser();
    const code = await requestCode(wrong);
    const expiredCode = await requestCode(expired);
    await db
      .update(users)
      .set({ emailCodeExpiresAt: new Date(Date.now() - 1000) })
      .where(eq(users.id, expired.userId));

    const bodies = [
      await (await verify(missing, "123456")).json(),
      await (await verify(wrong, code === "123456" ? "654321" : "123456")).json(),
      await (await verify(expired, expiredCode)).json(),
    ];

    expect(bodies[1]).toEqual(bodies[0]);
    expect(bodies[2]).toEqual(bodies[0]);
  });

  it("400: a code sent to one user does not verify another", async () => {
    const owner = await newUser();
    const other = await newUser();
    const code = await requestCode(owner);
    const otherCode = await requestCode(other);
    if (code === otherCode) return;

    const res = await verify(other, code);

    expect(res.status).toBe(400);
    expect((await row(other)).emailVerifiedAt).toBeNull();
    expect((await row(owner)).emailVerifiedAt).toBeNull();
  });

  it("400: the code must be exactly 6 digits", async () => {
    const user = await newUser();
    await requestCode(user);

    for (const code of ["12345", "1234567", "abcdef", "12 456", "", 123456, null]) {
      expect((await verify(user, code)).status).toBe(400);
    }
    expect((await row(user)).emailCodeAttempts).toBe(0);
  });

  it("400: unknown fields are rejected", async () => {
    const user = await newUser();
    const res = await call("POST", "/me/email/verify", user, { code: "123456", email: "a@b.c" });
    expect(res.status).toBe(400);
  });

  it("401 without a token", async () => {
    const res = await call("POST", "/me/email/verify", undefined, { code: "123456" });
    expect(res.status).toBe(401);
  });
});

describe("email verification and the rest of the app", () => {
  it("GET /me reports an unverified email for a new user", async () => {
    const user = await newUser();
    const me = await (await call("GET", "/me", user)).json();
    expect(me.data.email_verified).toBe(false);
  });

  it("login works without a verified email", async () => {
    const user = await newUser();
    const res = await server.post({
      path: "/auth/login",
      body: { email: user.email, password: user.password },
    });
    expect(res.status).toBe(200);
  });

  it("422: email_fallback cannot be turned on before the email is verified", async () => {
    const user = await newUser();

    const res = await call("PATCH", "/me/notification-preferences", user, {
      email_fallback: true,
    });

    expect(res.status).toBe(422);
    expect((await row(user)).emailFallback).toBe(false);
  });

  it("200: email_fallback can be turned on after verification and off at any time", async () => {
    const user = await newUser();
    await verify(user, await requestCode(user));

    const on = await call("PATCH", "/me/notification-preferences", user, { email_fallback: true });
    expect(on.status).toBe(200);
    expect((await on.json()).data.email_fallback).toBe(true);

    await db.update(users).set({ emailVerifiedAt: null }).where(eq(users.id, user.userId));
    const off = await call("PATCH", "/me/notification-preferences", user, { email_fallback: false });
    expect(off.status).toBe(200);
  });

  it("200: an account that already had email_fallback on can still save it while unverified", async () => {
    const user = await newUser();
    await db.update(users).set({ emailFallback: true }).where(eq(users.id, user.userId));

    const res = await call("PATCH", "/me/notification-preferences", user, {
      email_fallback: true,
      push: false,
    });

    expect(res.status).toBe(200);
  });

  it("other notification preferences can be changed without a verified email", async () => {
    const user = await newUser();

    const res = await call("PATCH", "/me/notification-preferences", user, {
      push: false,
      send_time: "07:00",
    });

    expect(res.status).toBe(200);
  });
});

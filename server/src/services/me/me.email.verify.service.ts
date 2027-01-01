import { timingSafeEqual } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema/users.js";
import {
  AUTH_MESSAGE,
  ME_MESSAGE,
} from "../../constants/response.message.js";
import { ApiError } from "../../utils/api.error.util.js";
import { findActiveProfile } from "../../utils/profile.util.js";
import {
  EMAIL_CODE_MAX_ATTEMPTS,
  hashEmailCode,
} from "../../utils/token.util.js";
import { VerifyEmailInput } from "../../validations/me.validation.js";

const sameHash = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export const verifyEmail = async ({
  userId,
  input,
}: {
  userId: string;
  input: VerifyEmailInput;
}) => {
  const accepted = await db.transaction(async (tx) => {
    const [user] = await tx
      .select({
        verifiedAt: users.emailVerifiedAt,
        hash: users.emailCodeHash,
        expiresAt: users.emailCodeExpiresAt,
        attempts: users.emailCodeAttempts,
      })
      .from(users)
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .for("update");

    if (!user) throw ApiError.unauthorized(AUTH_MESSAGE.TOKEN_INVALID);
    if (user.verifiedAt) return true;

    if (!user.hash || !user.expiresAt || user.expiresAt <= new Date()) {
      return false;
    }

    if (sameHash(user.hash, hashEmailCode({ userId, code: input.code }))) {
      await tx
        .update(users)
        .set({
          emailVerifiedAt: new Date(),
          emailCodeHash: null,
          emailCodeExpiresAt: null,
          emailCodeAttempts: 0,
        })
        .where(eq(users.id, userId));
      return true;
    }

    const attempts = user.attempts + 1;
    await tx
      .update(users)
      .set(
        attempts >= EMAIL_CODE_MAX_ATTEMPTS
          ? {
              emailCodeHash: null,
              emailCodeExpiresAt: null,
              emailCodeAttempts: 0,
            }
          : { emailCodeAttempts: attempts },
      )
      .where(eq(users.id, userId));
    return false;
  });

  if (!accepted) {
    throw ApiError.badRequest(ME_MESSAGE.EMAIL_CODE_INVALID, {
      code: [ME_MESSAGE.EMAIL_CODE_INVALID],
    });
  }

  return findActiveProfile(userId);
};

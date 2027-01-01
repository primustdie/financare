import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema/users.js";
import {
  AUTH_MESSAGE,
  ME_MESSAGE,
} from "../../constants/response.message.js";
import {
  EMAIL_CODE_COOLDOWN_LIMIT,
  EMAIL_CODE_HOURLY_LIMIT,
} from "../../constants/rate.limit.js";
import { logger } from "../../lib/logger.js";
import { ApiError } from "../../utils/api.error.util.js";
import { sendVerificationCode } from "../../utils/email.verification.util.js";
import { consumeRateLimit } from "../../utils/rate.limit.util.js";
import {
  EMAIL_CODE_TTL_MINUTES,
  generateEmailCode,
  hashEmailCode,
} from "../../utils/token.util.js";

export const sendEmailCode = async ({ userId }: { userId: string }) => {
  const [user] = await db
    .select({
      email: users.email,
      verifiedAt: users.emailVerifiedAt,
    })
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)));

  if (!user) throw ApiError.unauthorized(AUTH_MESSAGE.TOKEN_INVALID);
  if (user.verifiedAt) {
    throw ApiError.businessRule(ME_MESSAGE.EMAIL_ALREADY_VERIFIED);
  }

  const cooldown = await consumeRateLimit({
    key: `email-code-min:${userId}`,
    ...EMAIL_CODE_COOLDOWN_LIMIT,
  });
  if (cooldown.limited) {
    throw ApiError.tooManyRequests(
      ME_MESSAGE.EMAIL_CODE_TOO_SOON,
      cooldown.retryAfterSeconds,
    );
  }

  const hourly = await consumeRateLimit({
    key: `email-code-hour:${userId}`,
    ...EMAIL_CODE_HOURLY_LIMIT,
  });
  if (hourly.limited) {
    throw ApiError.tooManyRequests(
      ME_MESSAGE.EMAIL_CODE_LIMIT,
      hourly.retryAfterSeconds,
    );
  }

  const code = generateEmailCode();

  await db
    .update(users)
    .set({
      emailCodeHash: hashEmailCode({ userId, code }),
      emailCodeExpiresAt: sql`now() + ${EMAIL_CODE_TTL_MINUTES} * interval '1 minute'`,
      emailCodeAttempts: 0,
    })
    .where(eq(users.id, userId));

  try {
    await sendVerificationCode({ to: user.email, code });
  } catch (error) {
    logger.error("verification email failed", { userId, error: String(error) });
    await db
      .update(users)
      .set({ emailCodeHash: null, emailCodeExpiresAt: null })
      .where(eq(users.id, userId));
    throw ApiError.serviceUnavailable(ME_MESSAGE.EMAIL_SEND_FAILED);
  }
};

import { env } from "../config/env.js";
import { mailClient } from "../lib/mailer.js";
import { logger } from "../lib/logger.js";
import { EMAIL_CODE_TTL_MINUTES } from "./token.util.js";

export const sendVerificationCode = async ({
  to,
  code,
}: {
  to: string;
  code: string;
}) => {
  if (!mailClient.isConfigured()) {
    if (env?.NODE_ENV === "development") {
      logger.info("verification email (development only)", { to, code });
      return;
    }
    throw new Error("email is not configured");
  }

  await mailClient.send({
    to,
    subject: "Kode verifikasi email Financare",
    text:
      `Kode verifikasi Anda: ${code}\n\n` +
      `Kode berlaku ${EMAIL_CODE_TTL_MINUTES} menit dan hanya bisa dipakai sekali.\n\n` +
      "Jika Anda tidak memintanya, abaikan email ini.",
  });
};

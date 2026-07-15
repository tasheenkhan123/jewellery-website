import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";

function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

/** Issues a fresh verification token for the user and emails the confirm link. */
export async function issueVerificationEmail(userId: string, email: string): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const ttlMinutes = Number(process.env.EMAIL_VERIFICATION_TOKEN_TTL_MINUTES ?? 1440) || 1440;
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  await prisma.emailVerificationToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  const verifyUrl = `${siteOrigin()}/verify-email?token=${rawToken}`;
  await sendVerificationEmail({ buyerEmail: email, verifyUrl });
}

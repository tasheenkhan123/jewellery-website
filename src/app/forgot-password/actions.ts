"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/buyer-auth";
import { sendPasswordResetEmail } from "@/lib/email";
import { RATE_LIMITS, getClientIp, hitRateLimits, waitMinutes } from "@/lib/rate-limit";

function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export async function requestResetAction(formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") ?? ""));

  // Counted before looking the email up, so the answer is the same whether or not
  // an account exists (it can't be used to find out which emails have accounts).
  const limit = await hitRateLimits([
    { rule: RATE_LIMITS.forgotPerIp, key: await getClientIp() },
    { rule: RATE_LIMITS.forgotPerEmail, key: email },
  ]);
  if (!limit.allowed) {
    redirect(`/forgot-password?error=rate&wait=${waitMinutes(limit.retryAfterSeconds)}`);
  }

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;

  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const ttlMinutes = Number(process.env.PASSWORD_RESET_TOKEN_TTL_MINUTES ?? 60) || 60;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const resetUrl = `${siteOrigin()}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail({ buyerEmail: user.email, resetUrl });
  }

  // Always redirect the same way, whether or not the email matched an
  // account — avoids leaking which emails have accounts.
  redirect("/forgot-password?sent=1");
}

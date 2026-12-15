"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  BUYER_COOKIE_NAME,
  BUYER_SESSION_MAX_AGE_SECONDS,
  createBuyerSessionToken,
  normalizeEmail,
  safeNextPath,
} from "@/lib/buyer-auth";
import { hashPassword } from "@/lib/password";
import { issueVerificationEmail } from "@/lib/email-verification";
import { RATE_LIMITS, getClientIp, hitRateLimit, waitMinutes } from "@/lib/rate-limit";

function errorRedirect(code: string, next: string): never {
  redirect(`/signup?error=${code}${next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`);
}

export async function signupAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));

  if (!email || password.length < 8) errorRedirect("weak", next);
  if (password !== confirmPassword) errorRedirect("mismatch", next);

  // After the cheap form checks (a typo shouldn't use up an attempt), before the
  // expensive and abusable part: the email lookup, password hashing, sending an email.
  const limit = await hitRateLimit(RATE_LIMITS.signupPerIp, await getClientIp());
  if (!limit.allowed) errorRedirect(`rate&wait=${waitMinutes(limit.retryAfterSeconds)}`, next);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) errorRedirect("email_taken", next);

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email, passwordHash, name: name || null },
  });

  await issueVerificationEmail(user.id, user.email);

  const store = await cookies();
  store.set(BUYER_COOKIE_NAME, createBuyerSessionToken(user.id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: BUYER_SESSION_MAX_AGE_SECONDS,
  });

  redirect(next);
}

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
import { verifyPassword } from "@/lib/password";
import { RATE_LIMITS, getClientIp, hitRateLimits, resetRateLimit, waitMinutes } from "@/lib/rate-limit";

function nextParam(next: string) {
  return next !== "/account" ? `&next=${encodeURIComponent(next)}` : "";
}

export async function loginAction(formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));

  // Rate limit BEFORE checking the password: verifying is the expensive, guessable part.
  const ip = await getClientIp();
  const pairKey = `${ip}|${email}`;
  const limit = await hitRateLimits([
    { rule: RATE_LIMITS.loginPerIpAndEmail, key: pairKey },
    { rule: RATE_LIMITS.loginPerIp, key: ip },
  ]);
  if (!limit.allowed) {
    redirect(`/login?error=rate&wait=${waitMinutes(limit.retryAfterSeconds)}${nextParam(next)}`);
  }

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !ok) {
    redirect(`/login?error=1${nextParam(next)}`);
  }

  // Right password: this person's failed tries no longer count against them.
  await resetRateLimit(RATE_LIMITS.loginPerIpAndEmail, pairKey);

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

export async function logoutAction() {
  const store = await cookies();
  store.delete(BUYER_COOKIE_NAME);
  redirect("/login");
}

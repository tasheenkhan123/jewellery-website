"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, SESSION_MAX_AGE_SECONDS, createSessionToken, verifyAdminCredentials } from "@/lib/auth";
import { RATE_LIMITS, getClientIp, hitRateLimit, resetRateLimit, waitMinutes } from "@/lib/rate-limit";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin");
  const nextParam = next && next !== "/admin" ? `&next=${encodeURIComponent(next)}` : "";

  const ip = await getClientIp();
  const limit = await hitRateLimit(RATE_LIMITS.adminLoginPerIp, ip);
  if (!limit.allowed) {
    redirect(`/admin/login?error=rate&wait=${waitMinutes(limit.retryAfterSeconds)}${nextParam}`);
  }

  if (!verifyAdminCredentials(email, password)) {
    redirect(`/admin/login?error=1${nextParam}`);
  }

  await resetRateLimit(RATE_LIMITS.adminLoginPerIp, ip);

  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, createSessionToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  redirect(next && next.startsWith("/admin") ? next : "/admin");
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE_NAME);
  redirect("/admin/login");
}

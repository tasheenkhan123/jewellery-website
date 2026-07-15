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

export async function loginAction(formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !ok) {
    redirect(`/login?error=1${next !== "/account" ? `&next=${encodeURIComponent(next)}` : ""}`);
  }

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

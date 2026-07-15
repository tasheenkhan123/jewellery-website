"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getBuyerSession } from "@/lib/buyer-guard";
import { issueVerificationEmail } from "@/lib/email-verification";

export async function confirmEmailAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token) redirect("/account");

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const verificationToken = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } });

  const valid = verificationToken && !verificationToken.usedAt && verificationToken.expiresAt > new Date();
  if (!verificationToken || !valid) {
    redirect("/verify-email?error=invalid");
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: verificationToken.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.update({ where: { id: verificationToken.id }, data: { usedAt: new Date() } }),
    prisma.emailVerificationToken.deleteMany({
      where: { userId: verificationToken.userId, id: { not: verificationToken.id }, usedAt: null },
    }),
  ]);

  redirect("/account?verified=1");
}

export async function resendVerificationAction() {
  const session = await getBuyerSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (user && !user.emailVerifiedAt) {
    await issueVerificationEmail(user.id, user.email);
  }

  redirect("/account?resent=1");
}

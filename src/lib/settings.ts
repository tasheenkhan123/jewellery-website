import "server-only";
import { prisma } from "@/lib/prisma";

const SETTINGS_ID = 1;

/** Settings is a single-row table; ensures that row exists then returns it. */
export async function getSettings() {
  const existing = await prisma.settings.findUnique({ where: { id: SETTINGS_ID } });
  if (existing) return existing;
  return prisma.settings.create({ data: { id: SETTINGS_ID, shippingAmount: 0 } });
}

/** FR-7.5 — admin-configurable flat/free shipping amount, in EUR cents. */
export async function setShippingAmount(shippingAmountCents: number) {
  return prisma.settings.upsert({
    where: { id: SETTINGS_ID },
    update: { shippingAmount: shippingAmountCents },
    create: { id: SETTINGS_ID, shippingAmount: shippingAmountCents },
  });
}

import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { FulfillmentStatus, PaymentStatus, ProductStatus } from "@/generated/prisma/enums";

export function generateOrderNumber(): string {
  const time = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `V-${time}${rand}`;
}

export type CreateOrderLineItem = {
  productId: string | null;
  variantId: string | null;
  nameSnapshot: string;
  variantLabelSnapshot: string | null;
  priceSnapshot: number; // EUR cents
  qty: number;
};

export type CreateOrderInput = {
  stripeSessionId: string;
  userId: string | null;
  buyerEmail: string;
  shippingName: string | null;
  shippingAddress: string | null; // JSON-encoded
  subtotal: number;
  shippingAmount: number;
  total: number;
  lineItems: CreateOrderLineItem[];
};

/**
 * Creates the Order + OrderLineItems and takes variant stock, all in one
 * transaction (FR-4.6/4.8). Idempotent on stripeSessionId so a retried
 * webhook delivery never double-books an order (FR-4.7).
 *
 * Stock is taken with one atomic conditional UPDATE per line:
 *   UPDATE "Variant" SET "stockQty" = "stockQty" - qty
 *   WHERE id = ? AND "stockQty" >= qty
 * Postgres locks the row while it updates it, and a second buyer's UPDATE
 * waits, then re-checks the WHERE against the new value. So two buyers of
 * the last item can't both win (the old read-subtract-write could: both
 * read 1, both wrote 0).
 *
 * If a line can't get its stock (0 rows updated), Stripe has already taken
 * the money, so the order is still recorded, stock is left alone (never
 * negative), and the order is marked NeedsRefund for the owner to refund.
 * Stock already taken for the order's other lines stays taken: the owner
 * can ship those and refund only the missing piece.
 */
export async function createOrderFromCheckoutSession(input: CreateOrderInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { stripeSessionId: input.stripeSessionId } });
    if (existing) return { order: existing, created: false as const, shortLines: [] };

    let order = await tx.order.create({
      data: {
        number: generateOrderNumber(),
        userId: input.userId,
        buyerEmail: input.buyerEmail,
        shippingName: input.shippingName,
        shippingAddress: input.shippingAddress,
        subtotal: input.subtotal,
        shippingAmount: input.shippingAmount,
        total: input.total,
        paymentStatus: PaymentStatus.paid,
        fulfillmentStatus: FulfillmentStatus.Paid,
        stripeSessionId: input.stripeSessionId,
        lineItems: {
          create: input.lineItems.map((li) => ({
            productId: li.productId,
            variantId: li.variantId,
            nameSnapshot: li.nameSnapshot,
            variantLabelSnapshot: li.variantLabelSnapshot,
            priceSnapshot: li.priceSnapshot,
            qty: li.qty,
          })),
        },
      },
      include: { lineItems: true },
    });

    // Take stock LAST: the UPDATE locks the variant row until COMMIT, so doing
    // it at the end keeps that lock (and other buyers' wait) as short as possible.
    // Lines are sorted by variant id so every transaction locks rows in the
    // same order. Otherwise order A (ring, then chain) and order B (chain,
    // then ring) could each hold one lock and wait for the other: a deadlock.
    const shortLines: CreateOrderLineItem[] = [];
    const byVariant = [...input.lineItems].sort((a, b) => (a.variantId ?? "").localeCompare(b.variantId ?? ""));
    for (const li of byVariant) {
      if (!li.variantId) continue;
      const { count } = await tx.variant.updateMany({
        where: { id: li.variantId, stockQty: { gte: li.qty } },
        data: { stockQty: { decrement: li.qty } },
      });
      if (count === 0) shortLines.push(li);
    }

    if (shortLines.length > 0) {
      order = await tx.order.update({
        where: { id: order.id },
        data: { fulfillmentStatus: FulfillmentStatus.NeedsRefund },
        include: { lineItems: true },
      });
      for (const li of shortLines) {
        console.error(
          `[orders] order ${order.number} is short of stock for variant ${li.variantId} (wanted ${li.qty}). Marked NeedsRefund.`
        );
      }
    }

    return { order, created: true as const, shortLines };
  });
}

export function getOrderByStripeSessionId(stripeSessionId: string) {
  return prisma.order.findUnique({
    where: { stripeSessionId },
    include: { lineItems: true },
  });
}

export function getOrder(id: string) {
  return prisma.order.findUnique({ where: { id }, include: { lineItems: true } });
}

/** A buyer's own order history, most recent first. */
export function getOrdersByUserId(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { lineItems: true },
    orderBy: { createdAt: "desc" },
  });
}

/** All orders, or only those with the given fulfillment status. */
export function listOrders(status?: FulfillmentStatus) {
  return prisma.order.findMany({
    where: status ? { fulfillmentStatus: status } : undefined,
    include: { lineItems: true },
    orderBy: { createdAt: "desc" },
  });
}

export function recentOrders(limit = 10) {
  return prisma.order.findMany({
    include: { lineItems: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markOrderShipped(id: string, trackingNumber: string, carrier: string) {
  return prisma.order.update({
    where: { id },
    data: { fulfillmentStatus: FulfillmentStatus.Shipped, trackingNumber, carrier },
  });
}

export async function setOrderFulfillmentStatus(id: string, status: FulfillmentStatus) {
  return prisma.order.update({ where: { id }, data: { fulfillmentStatus: status } });
}

/** Published-product variants at or below the low-stock threshold, for the dashboard. */
export async function lowStockVariants(threshold = 2) {
  const variants = await prisma.variant.findMany({
    where: { stockQty: { lte: threshold }, product: { status: ProductStatus.published } },
    include: { product: true },
    orderBy: { stockQty: "asc" },
  });
  return variants;
}

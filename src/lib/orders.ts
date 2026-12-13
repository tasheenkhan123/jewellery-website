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
 * Creates the Order + OrderLineItems and decrements variant stock, all in
 * one transaction (FR-4.6/4.8). Idempotent on stripeSessionId so a retried
 * webhook delivery never double-books an order (FR-4.7).
 *
 * Stock decrement is clamped at zero rather than rejected: by the time
 * Stripe confirms payment, money has already changed hands, so the order
 * must be recorded regardless of a stock race between checkout-session
 * creation and webhook delivery. A clamp-to-zero is logged loudly so the
 * admin can reconcile an oversold variant manually (out of scope: a stock
 * "hold" at session creation, which would need a background sweeper for
 * abandoned sessions).
 */
export async function createOrderFromCheckoutSession(input: CreateOrderInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({ where: { stripeSessionId: input.stripeSessionId } });
    if (existing) return { order: existing, created: false as const };

    const order = await tx.order.create({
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

    for (const li of input.lineItems) {
      if (!li.variantId) continue;
      const variant = await tx.variant.findUnique({ where: { id: li.variantId } });
      if (!variant) continue;
      const nextStock = Math.max(0, variant.stockQty - li.qty);
      if (variant.stockQty - li.qty < 0) {
        console.warn(
          `[orders] variant ${li.variantId} oversold on order ${order.number}: had ${variant.stockQty}, sold ${li.qty}. Clamped to 0.`
        );
      }
      await tx.variant.update({ where: { id: li.variantId }, data: { stockQty: nextStock } });
    }

    return { order, created: true as const };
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

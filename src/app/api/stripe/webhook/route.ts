import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { createOrderFromCheckoutSession, type CreateOrderLineItem } from "@/lib/orders";
import { sendOrderConfirmation, sendOwnerAlert } from "@/lib/email";

export const runtime = "nodejs";

/**
 * Stripe is the source of truth for "paid" (FR-4.7), not the client
 * redirect to /order/thank-you. This handler verifies the signature, then
 * on checkout.session.completed creates the Order + line items and
 * decrements stock in one transaction (FR-4.6/4.8), idempotent on the
 * Stripe session id (FR-4.7 — safe against duplicate webhook deliveries).
 */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    console.error("[stripe:webhook] Stripe or STRIPE_WEBHOOK_SECRET not configured");
    return NextResponse.json({ error: "Payments not configured yet" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("missing stripe-signature header");
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe:webhook] signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const sessionStub = event.data.object as Stripe.Checkout.Session;

  // Re-fetch with line items + their product metadata expanded — the
  // webhook payload alone doesn't include line items.
  const session = await stripe.checkout.sessions.retrieve(sessionStub.id, {
    expand: ["line_items", "line_items.data.price.product"],
  });

  if (session.payment_status !== "paid") {
    return NextResponse.json({ received: true });
  }

  const lines = session.line_items?.data ?? [];
  const lineItems: CreateOrderLineItem[] = [];
  let subtotal = 0;

  for (const line of lines) {
    const product = typeof line.price?.product === "object" ? line.price.product : null;
    const metadata = (product && "metadata" in product ? product.metadata : undefined) ?? {};
    const qty = line.quantity ?? 1;
    const unitAmount = line.price?.unit_amount ?? Math.round((line.amount_total ?? 0) / qty);

    if (metadata.type === "shipping") continue; // the shipping line isn't a purchased item

    const slug = metadata.slug;
    const variantValue = metadata.variantId;
    let productId: string | null = null;
    let variantId: string | null = null;
    let variantLabel: string | null = null;

    if (slug) {
      const dbProduct = await prisma.product.findUnique({
        where: { slug },
        include: { variants: true },
      });
      if (dbProduct) {
        productId = dbProduct.id;
        const variant = dbProduct.variants.find((v) => v.value === variantValue);
        if (variant) {
          variantId = variant.id;
          variantLabel = variant.label;
        }
      }
    }

    lineItems.push({
      productId,
      variantId,
      nameSnapshot: (product && "name" in product ? product.name : undefined) ?? line.description ?? "Item",
      variantLabelSnapshot: variantLabel,
      priceSnapshot: unitAmount,
      qty,
    });
    subtotal += unitAmount * qty;
  }

  const shippingAmount = Number(session.metadata?.shippingAmount ?? 0) || 0;
  const total = session.amount_total ?? subtotal + shippingAmount;
  const userId = session.client_reference_id ?? null;
  const buyerEmail = session.customer_details?.email ?? "unknown@vesper.local";
  const shippingDetails = session.collected_information?.shipping_details;
  const shippingName = shippingDetails?.name ?? session.customer_details?.name ?? null;
  const shippingAddress = shippingDetails?.address ?? session.customer_details?.address ?? null;

  const { order, created, shortLines } = await createOrderFromCheckoutSession({
    stripeSessionId: session.id,
    userId,
    buyerEmail,
    shippingName,
    shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null,
    subtotal,
    shippingAmount,
    total,
    lineItems,
  });

  if (created) {
    const emailPayload = {
      orderNumber: order.number,
      buyerEmail,
      lineItems: lineItems.map((li) => ({
        name: li.nameSnapshot,
        variantLabel: li.variantLabelSnapshot,
        qty: li.qty,
        priceCents: li.priceSnapshot,
      })),
      subtotalCents: subtotal,
      shippingCents: shippingAmount,
      totalCents: total,
    };
    await Promise.all([
      sendOrderConfirmation(emailPayload),
      sendOwnerAlert({ ...emailPayload, needsRefund: shortLines.length > 0 }),
    ]);
  }

  return NextResponse.json({ received: true });
}

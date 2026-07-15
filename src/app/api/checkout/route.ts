import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type Stripe from "stripe";
import { cookies } from "next/headers";
import { getProduct } from "@/lib/store";
import { getSettings } from "@/lib/settings";
import { getStripe } from "@/lib/stripe";
import { BUYER_COOKIE_NAME, verifyBuyerSessionToken } from "@/lib/buyer-auth";

export const runtime = "nodejs";

type CheckoutItem = { slug: string; variantId: string; qty: number };

function isCheckoutItem(value: unknown): value is CheckoutItem {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.slug === "string" &&
    typeof v.variantId === "string" &&
    typeof v.qty === "number" &&
    Number.isInteger(v.qty) &&
    v.qty > 0
  );
}

// Countries the atelier currently ships insured, signed-for deliveries to.
// Adjust freely — this is a storefront config choice, not a BRD constraint.
const SHIPPING_COUNTRIES: Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[] = [
  "US", "CA", "GB", "IE", "FR", "DE", "ES", "IT", "NL", "BE", "AT", "PT", "SE", "DK", "FI", "NO", "CH", "AU", "NZ",
];

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: "Payments not configured yet" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const items = (body as { items?: unknown[] })?.items;
  if (!Array.isArray(items) || items.length === 0 || !items.every(isCheckoutItem)) {
    return NextResponse.json({ error: "Your case is empty" }, { status: 400 });
  }

  // FR-3.4 — re-validate published + stock at checkout time.
  const unavailable: { slug: string; variantId: string; reason: string }[] = [];
  const lineItems: {
    price_data: {
      currency: string;
      unit_amount: number;
      product_data: { name: string; metadata: Record<string, string> };
    };
    quantity: number;
  }[] = [];

  for (const item of items as CheckoutItem[]) {
    const product = await getProduct(item.slug);
    if (!product) {
      unavailable.push({ slug: item.slug, variantId: item.variantId, reason: "no longer available" });
      continue;
    }
    if (product.soldOut) {
      unavailable.push({ slug: item.slug, variantId: item.variantId, reason: "sold" });
      continue;
    }
    const variant = product.variants.find((v) => v.id === item.variantId);
    if (!variant) {
      unavailable.push({ slug: item.slug, variantId: item.variantId, reason: "variant not found" });
      continue;
    }
    if (variant.stock < item.qty) {
      unavailable.push({ slug: item.slug, variantId: item.variantId, reason: "insufficient stock" });
      continue;
    }

    lineItems.push({
      price_data: {
        currency: "eur",
        unit_amount: Math.round(product.price * 100),
        product_data: {
          name: variant.label === "One Size" ? product.name : `${product.name} — ${variant.label}`,
          metadata: { slug: product.slug, variantId: variant.id },
        },
      },
      quantity: item.qty,
    });
  }

  if (unavailable.length > 0) {
    return NextResponse.json(
      { error: "Some pieces in your case are no longer available", unavailable },
      { status: 409 }
    );
  }

  const settings = await getSettings();
  if (settings.shippingAmount > 0) {
    lineItems.push({
      price_data: {
        currency: "eur",
        unit_amount: settings.shippingAmount,
        product_data: { name: "Shipping", metadata: { type: "shipping" } },
      },
      quantity: 1,
    });
  }

  const origin =
    request.headers.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(request.url).origin;

  const buyerSession = verifyBuyerSessionToken((await cookies()).get(BUYER_COOKIE_NAME)?.value);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
      success_url: `${origin}/order/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/collection`,
      metadata: { shippingAmount: String(settings.shippingAmount) },
      ...(buyerSession ? { client_reference_id: buyerSession.userId } : {}),
    });

    if (!session.url) {
      return NextResponse.json({ error: "Could not start checkout" }, { status: 502 });
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[checkout] Stripe session creation failed:", err);
    return NextResponse.json({ error: "Could not start checkout" }, { status: 502 });
  }
}

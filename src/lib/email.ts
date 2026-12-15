import "server-only";

// Transactional email only (BRD FR-9.x / FR-9.4 — no marketing/urgency
// copy). When RESEND_API_KEY isn't set (e.g. fresh local checkout), we log
// the payload instead of sending, so the rest of the order flow still works
// without a mail provider configured.

export type OrderEmailLineItem = {
  name: string;
  variantLabel?: string | null;
  qty: number;
  priceCents: number;
};

export type OrderEmailPayload = {
  orderNumber: string;
  buyerEmail: string;
  lineItems: OrderEmailLineItem[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Set when stock ran out before the order could take it (owner alert only). */
  needsRefund?: boolean;
};

export type ShippedEmailPayload = {
  orderNumber: string;
  buyerEmail: string;
  trackingNumber: string;
  carrier: string;
};

function formatEur(cents: number): string {
  return `€${(cents / 100).toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fromAddress(): string {
  return process.env.RESEND_FROM_EMAIL || "VESPER <orders@vesper.example>";
}

function ownerAddress(): string {
  return process.env.OWNER_EMAIL || process.env.ADMIN_EMAIL || "";
}

async function send(to: string, subject: string, html: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const payload = { from: fromAddress(), to, subject, html, text };

  if (!apiKey) {
    console.log("[email:not-configured] would send email:", JSON.stringify(payload, null, 2));
    return;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`[email:error] Resend responded ${res.status}: ${body}`);
    }
  } catch (err) {
    console.error("[email:error] failed to send via Resend:", err);
  }
}

function lineItemsHtml(items: OrderEmailLineItem[]): string {
  return items
    .map(
      (i) =>
        `<tr><td style="padding:4px 12px 4px 0">${i.name}${i.variantLabel ? ` — ${i.variantLabel}` : ""} × ${i.qty}</td><td style="padding:4px 0;text-align:right">${formatEur(i.priceCents * i.qty)}</td></tr>`
    )
    .join("");
}

function lineItemsText(items: OrderEmailLineItem[]): string {
  return items
    .map((i) => `  ${i.name}${i.variantLabel ? ` — ${i.variantLabel}` : ""} × ${i.qty} — ${formatEur(i.priceCents * i.qty)}`)
    .join("\n");
}

/** FR-9.1 — buyer confirmation, sent once the webhook marks an order paid. */
export async function sendOrderConfirmation(order: OrderEmailPayload) {
  const subject = `Your VESPER order — No. ${order.orderNumber}`;
  const html = `
    <p>Thank you for your order.</p>
    <p>Order number: <strong>${order.orderNumber}</strong></p>
    <table>${lineItemsHtml(order.lineItems)}</table>
    <p>Subtotal: ${formatEur(order.subtotalCents)}<br/>
    Shipping: ${formatEur(order.shippingCents)}<br/>
    Total: ${formatEur(order.totalCents)}</p>
    <p>We'll write again once your piece has left the atelier.</p>
  `;
  const text = `Thank you for your order.\nOrder number: ${order.orderNumber}\n\n${lineItemsText(order.lineItems)}\n\nSubtotal: ${formatEur(order.subtotalCents)}\nShipping: ${formatEur(order.shippingCents)}\nTotal: ${formatEur(order.totalCents)}\n\nWe'll write again once your piece has left the atelier.`;
  await send(order.buyerEmail, subject, html, text);
}

/** FR-9.2 — new-order alert to the owner. */
export async function sendOwnerAlert(order: OrderEmailPayload) {
  const to = ownerAddress();
  if (!to) {
    console.log("[email:not-configured] no OWNER_EMAIL/ADMIN_EMAIL set, skipping owner alert for", order.orderNumber);
    return;
  }
  const warning = order.needsRefund
    ? "ACTION NEEDED: stock ran out before this paid order could take it. Refund the missing piece(s) in Stripe."
    : "";
  const subject = order.needsRefund
    ? `NEEDS REFUND — order No. ${order.orderNumber}`
    : `New order — No. ${order.orderNumber}`;
  const html = `
    ${warning ? `<p><strong>${warning}</strong></p>` : ""}
    <p>New paid order from ${order.buyerEmail}.</p>
    <table>${lineItemsHtml(order.lineItems)}</table>
    <p>Total: ${formatEur(order.totalCents)}</p>
  `;
  const text = `${warning ? `${warning}\n\n` : ""}New paid order from ${order.buyerEmail}.\n\n${lineItemsText(order.lineItems)}\n\nTotal: ${formatEur(order.totalCents)}`;
  await send(to, subject, html, text);
}

export type PasswordResetEmailPayload = {
  buyerEmail: string;
  resetUrl: string;
};

/** Sent from the forgot-password flow. */
export async function sendPasswordResetEmail(payload: PasswordResetEmailPayload) {
  const subject = "Reset your VESPER password";
  const html = `
    <p>We received a request to reset your VESPER account password.</p>
    <p><a href="${payload.resetUrl}">Reset your password</a></p>
    <p>This link expires shortly. If you didn't request this, you can ignore this email.</p>
  `;
  const text = `Reset your VESPER password: ${payload.resetUrl}\n\nIf you didn't request this, you can ignore this email.`;
  await send(payload.buyerEmail, subject, html, text);
}

export type VerificationEmailPayload = {
  buyerEmail: string;
  verifyUrl: string;
};

/** Sent right after signup, and again on request from the account banner. */
export async function sendVerificationEmail(payload: VerificationEmailPayload) {
  const subject = "Confirm your VESPER account";
  const html = `
    <p>Welcome to VESPER. Confirm this email address to finish setting up your account.</p>
    <p><a href="${payload.verifyUrl}">Confirm email address</a></p>
    <p>This link expires shortly. If you didn't create this account, you can ignore this email.</p>
  `;
  const text = `Confirm your VESPER account: ${payload.verifyUrl}\n\nIf you didn't create this account, you can ignore this email.`;
  await send(payload.buyerEmail, subject, html, text);
}

/** FR-9.3 — shipping notice with tracking, sent when admin marks Shipped. */
export async function sendShippedEmail(payload: ShippedEmailPayload) {
  const subject = `Your VESPER order has shipped — No. ${payload.orderNumber}`;
  const html = `
    <p>Order <strong>${payload.orderNumber}</strong> has left the atelier.</p>
    <p>Carrier: ${payload.carrier}<br/>Tracking number: ${payload.trackingNumber}</p>
  `;
  const text = `Order ${payload.orderNumber} has left the atelier.\nCarrier: ${payload.carrier}\nTracking number: ${payload.trackingNumber}`;
  await send(payload.buyerEmail, subject, html, text);
}

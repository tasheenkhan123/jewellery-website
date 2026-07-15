"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/admin-guard";
import { markOrderShipped, setOrderFulfillmentStatus, getOrder } from "@/lib/orders";
import { sendShippedEmail } from "@/lib/email";

export async function markShippedAction(orderId: string, formData: FormData) {
  await requireAdminSession();
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();
  const carrier = String(formData.get("carrier") ?? "").trim();
  if (!trackingNumber || !carrier) return;

  const order = await markOrderShipped(orderId, trackingNumber, carrier);

  // FR-9.3 — shipping notice with tracking, triggered by this admin action.
  await sendShippedEmail({
    orderNumber: order.number,
    buyerEmail: order.buyerEmail,
    trackingNumber,
    carrier,
  });

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

const ALLOWED_STATUSES = new Set(["Paid", "Shipped", "Delivered", "Cancelled"]);

export async function setStatusAction(orderId: string, formData: FormData) {
  await requireAdminSession();
  const status = String(formData.get("status") ?? "");
  if (!ALLOWED_STATUSES.has(status)) return;
  const existing = await getOrder(orderId);
  if (!existing) return;
  await setOrderFulfillmentStatus(orderId, status);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

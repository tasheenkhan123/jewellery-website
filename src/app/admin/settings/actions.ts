"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/admin-guard";
import { setShippingAmount } from "@/lib/settings";

export async function saveSettingsAction(formData: FormData) {
  await requireAdminSession();
  const shippingEur = Number(formData.get("shippingAmount"));
  const cents = Math.max(0, Math.round((Number.isFinite(shippingEur) ? shippingEur : 0) * 100));
  await setShippingAmount(cents);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

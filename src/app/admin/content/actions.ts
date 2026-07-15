"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/admin-guard";
import { upsertContentPage } from "@/lib/content";

export async function saveContentAction(slug: string, formData: FormData) {
  await requireAdminSession();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body) return;
  await upsertContentPage(slug, title, body);
  revalidatePath("/admin/content");
  revalidatePath(`/admin/content/${slug}`);
  revalidatePath(`/content/${slug}`);
}

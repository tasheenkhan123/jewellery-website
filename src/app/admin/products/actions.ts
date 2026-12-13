"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/admin-guard";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  setProductPublished,
  setProductSoldOut,
  type ProductInput,
  type VariantInput,
} from "@/lib/admin-products";
import { Category, ProductStatus, VariantType } from "@/generated/prisma/enums";
import { isEnumValue } from "@/lib/enums";

function parseVariants(raw: FormDataEntryValue | null): VariantInput[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((row): row is { id?: string; label?: string; value?: string; stockQty?: number } => !!row && typeof row === "object")
    .filter((row) => String(row.label ?? "").trim() && String(row.value ?? "").trim())
    .map((row) => ({
      id: row.id || undefined,
      label: String(row.label).trim(),
      value: String(row.value).trim(),
      stockQty: Math.max(0, Number(row.stockQty) || 0),
    }));
}

function readProductForm(formData: FormData): ProductInput {
  // Form values are plain strings; check them against the enums instead of casting.
  const category = formData.get("category");
  const variantType = formData.get("variantType");
  if (!isEnumValue(Category, category)) throw new Error("Invalid category");
  if (!isEnumValue(VariantType, variantType)) throw new Error("Invalid variant type");
  const basePriceEur = Number(formData.get("basePrice"));
  return {
    slug: String(formData.get("slug") ?? "").trim(),
    caseNo: String(formData.get("caseNo") ?? "").trim(),
    name: String(formData.get("name") ?? "").trim(),
    category,
    description: String(formData.get("description") ?? "").trim(),
    basePriceCents: Math.round((Number.isFinite(basePriceEur) ? basePriceEur : 0) * 100),
    image: String(formData.get("image") ?? "").trim(),
    variantType,
    status: formData.get("status") === ProductStatus.published ? ProductStatus.published : ProductStatus.draft,
    soldOut: formData.get("soldOut") === "on",
    variants: parseVariants(formData.get("variantsJson")),
  };
}

export async function createProductAction(formData: FormData) {
  await requireAdminSession();
  const input = readProductForm(formData);
  const product = await createProduct(input);
  revalidatePath("/admin/products");
  revalidatePath("/collection");
  revalidatePath("/");
  redirect(`/admin/products/${product.id}`);
}

export async function updateProductAction(id: string, formData: FormData) {
  await requireAdminSession();
  const input = readProductForm(formData);
  await updateProduct(id, input);
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/collection");
  revalidatePath(`/piece/${input.slug}`);
  revalidatePath("/");
  redirect(`/admin/products/${id}?saved=1`);
}

export async function deleteProductAction(id: string) {
  await requireAdminSession();
  await deleteProduct(id);
  revalidatePath("/admin/products");
  revalidatePath("/collection");
  revalidatePath("/");
  redirect("/admin/products");
}

export async function togglePublishAction(id: string, published: boolean) {
  await requireAdminSession();
  await setProductPublished(id, published);
  revalidatePath("/admin/products");
  revalidatePath("/collection");
  revalidatePath("/");
}

export async function toggleSoldOutAction(id: string, soldOut: boolean) {
  await requireAdminSession();
  await setProductSoldOut(id, soldOut);
  revalidatePath("/admin/products");
  revalidatePath("/collection");
  revalidatePath("/");
}

import "server-only";
import { prisma } from "@/lib/prisma";

// Identical shapes to src/data/catalog.ts so the storefront pages can swap
// their import without any markup changes. This module is the live,
// admin-managed catalog (Prisma/SQLite locally, Postgres in production);
// src/data/catalog.ts remains untouched as a static snapshot because
// src/lib/cart.tsx (off-limits, client-side) reads it synchronously for the
// bag's subtotal — see README-ADMIN.md "Known deviations" for detail.

export type Category = "rings" | "necklaces" | "earrings";

export type Variant = {
  id: string;
  label: string;
  stock: number;
};

export type VariantType = "ring_size" | "chain_length" | "default";

export type Product = {
  slug: string;
  caseNo: string;
  name: string;
  category: Category;
  price: number; // EUR
  description: string;
  image: string; // path under /photos
  variantType: VariantType;
  variants: Variant[];
  soldOut?: boolean;
};

function toEur(cents: number): number {
  return Math.round(cents) / 100;
}

export function mapProduct(row: {
  slug: string;
  caseNo: string;
  name: string;
  category: string;
  basePrice: number;
  description: string;
  image: string;
  variantType: string;
  soldOut: boolean;
  variants: { value: string; label: string; stockQty: number }[];
}): Product {
  const variants: Variant[] = row.variants.map((v) => ({
    id: v.value,
    label: v.label,
    stock: v.stockQty,
  }));
  const allSold = variants.length > 0 && variants.every((v) => v.stock <= 0);
  return {
    slug: row.slug,
    caseNo: row.caseNo,
    name: row.name,
    category: row.category as Category,
    price: toEur(row.basePrice),
    description: row.description,
    image: row.image,
    variantType: row.variantType as VariantType,
    variants,
    soldOut: row.soldOut || allSold,
  };
}

/** Published products, storefront-ready. Ordered by case number. */
export async function getProducts(): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { status: "published" },
    include: { variants: { orderBy: { value: "asc" } } },
    orderBy: { caseNo: "asc" },
  });
  return rows.map(mapProduct);
}

/** A single published product by slug, or undefined if missing/unpublished. */
export async function getProduct(slug: string): Promise<Product | undefined> {
  const row = await prisma.product.findFirst({
    where: { slug, status: "published" },
    include: { variants: { orderBy: { value: "asc" } } },
  });
  return row ? mapProduct(row) : undefined;
}

/** Published products in a category. */
export async function byCategory(category: Category): Promise<Product[]> {
  const rows = await prisma.product.findMany({
    where: { status: "published", category },
    include: { variants: { orderBy: { value: "asc" } } },
    orderBy: { caseNo: "asc" },
  });
  return rows.map(mapProduct);
}

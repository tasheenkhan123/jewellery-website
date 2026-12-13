import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { ProductStatus, type Category, type VariantType } from "@/generated/prisma/enums";

/** All products regardless of publish status — for the admin list/edit views. */
export function listAllProducts() {
  return prisma.product.findMany({
    include: { variants: { orderBy: { value: "asc" } } },
    orderBy: { caseNo: "asc" },
  });
}

export function getAdminProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: { variants: { orderBy: { value: "asc" } } },
  });
}

export type VariantInput = {
  id?: string; // existing Variant.id, omitted for new rows
  label: string;
  value: string;
  stockQty: number;
};

export type ProductInput = {
  slug: string;
  caseNo: string;
  name: string;
  category: Category;
  description: string;
  basePriceCents: number;
  image: string;
  variantType: VariantType;
  status: ProductStatus;
  soldOut: boolean;
  variants: VariantInput[];
};

export async function createProduct(input: ProductInput) {
  return prisma.product.create({
    data: {
      slug: input.slug,
      caseNo: input.caseNo,
      name: input.name,
      category: input.category,
      description: input.description,
      basePrice: input.basePriceCents,
      image: input.image,
      variantType: input.variantType,
      status: input.status,
      soldOut: input.soldOut,
      variants: {
        create: input.variants.map((v) => ({
          type: input.variantType,
          label: v.label,
          value: v.value,
          stockQty: v.stockQty,
        })),
      },
    },
  });
}

/**
 * Updates product fields and reconciles the variant rows: existing variants
 * (matched by id) are updated in place, variants without an id are created,
 * and any existing variant not present in the input is deleted. Runs as one
 * transaction so a product never ends up with a half-applied variant set.
 */
export async function updateProduct(id: string, input: ProductInput) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.update({
      where: { id },
      data: {
        slug: input.slug,
        caseNo: input.caseNo,
        name: input.name,
        category: input.category,
        description: input.description,
        basePrice: input.basePriceCents,
        image: input.image,
        variantType: input.variantType,
        status: input.status,
        soldOut: input.soldOut,
      },
    });

    const existing = await tx.variant.findMany({ where: { productId: id } });
    const keptIds = new Set(input.variants.filter((v) => v.id).map((v) => v.id));
    const toDelete = existing.filter((v) => !keptIds.has(v.id));
    if (toDelete.length > 0) {
      await tx.variant.deleteMany({ where: { id: { in: toDelete.map((v) => v.id) } } });
    }

    for (const v of input.variants) {
      if (v.id) {
        await tx.variant.update({
          where: { id: v.id },
          data: { label: v.label, value: v.value, stockQty: v.stockQty, type: input.variantType },
        });
      } else {
        await tx.variant.create({
          data: {
            productId: id,
            type: input.variantType,
            label: v.label,
            value: v.value,
            stockQty: v.stockQty,
          },
        });
      }
    }

    return product;
  });
}

export async function deleteProduct(id: string) {
  return prisma.product.delete({ where: { id } });
}

export async function setProductPublished(id: string, published: boolean) {
  return prisma.product.update({
    where: { id },
    data: { status: published ? ProductStatus.published : ProductStatus.draft },
  });
}

export async function setProductSoldOut(id: string, soldOut: boolean) {
  return prisma.product.update({ where: { id }, data: { soldOut } });
}

const PHOTOS_DIR = path.join(process.cwd(), "public", "photos");
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

/** Lists available product photos for the admin's image picker. */
export async function listPhotoOptions(): Promise<string[]> {
  try {
    const files = await fs.readdir(PHOTOS_DIR);
    return files
      .filter((f) => IMAGE_EXTENSIONS.has(path.extname(f).toLowerCase()))
      .sort()
      .map((f) => `/photos/${f}`);
  } catch {
    return [];
  }
}

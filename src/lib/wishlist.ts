import "server-only";
import { prisma } from "@/lib/prisma";
import { mapProduct, type Product } from "@/lib/store";

export async function isWishlistedBySlug(userId: string, slug: string): Promise<boolean> {
  return (await prisma.wishlistItem.count({ where: { userId, product: { slug } } })) > 0;
}

export async function getWishlistSlugs(userId: string): Promise<string[]> {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    select: { product: { select: { slug: true } } },
  });
  return rows.map((r) => r.product.slug);
}

export async function addToWishlistBySlug(userId: string, slug: string): Promise<void> {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) return;
  await prisma.wishlistItem.upsert({
    where: { userId_productId: { userId, productId: product.id } },
    create: { userId, productId: product.id },
    update: {},
  });
}

export async function removeFromWishlistBySlug(userId: string, slug: string): Promise<void> {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (!product) return;
  await prisma.wishlistItem.deleteMany({ where: { userId, productId: product.id } });
}

/** Saved products, storefront-ready shape (same as getProducts()), most recently saved first. */
export async function listWishlistProducts(userId: string): Promise<Product[]> {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    include: { product: { include: { variants: { orderBy: { value: "asc" } } } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => mapProduct(r.product));
}

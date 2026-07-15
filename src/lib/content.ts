import "server-only";
import { prisma } from "@/lib/prisma";

/** BRD D12 / FR-8.1 — the three launch content pages, admin-editable. */
export const CONTENT_SLUGS = ["atelier-story", "materials", "shipping-returns"] as const;
export type ContentSlug = (typeof CONTENT_SLUGS)[number];

export function listContentPages() {
  return prisma.contentPage.findMany({ orderBy: { slug: "asc" } });
}

export function getContentPage(slug: string) {
  return prisma.contentPage.findUnique({ where: { slug } });
}

export async function upsertContentPage(slug: string, title: string, body: string) {
  return prisma.contentPage.upsert({
    where: { slug },
    update: { title, body },
    create: { slug, title, body },
  });
}

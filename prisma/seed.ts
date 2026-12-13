/**
 * Seeds the database with the 10 launch pieces (ported from
 * src/data/catalog.ts, unchanged there for src/lib/cart.tsx's benefit) plus
 * the three BRD-mandated content pages and default settings.
 *
 * Safe to re-run: products/variants/content/settings are wiped and
 * recreated; Order history is left untouched.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { ProductStatus } from "../src/generated/prisma/enums";
import { products as catalogProducts } from "../src/data/catalog";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set — see .env.example");
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function toCents(eur: number): number {
  return Math.round(eur * 100);
}

async function seedProducts() {
  await prisma.variant.deleteMany({});
  await prisma.product.deleteMany({});

  for (const p of catalogProducts) {
    await prisma.product.create({
      data: {
        slug: p.slug,
        caseNo: p.caseNo,
        name: p.name,
        category: p.category,
        description: p.description,
        basePrice: toCents(p.price),
        image: p.image,
        variantType: p.variantType,
        status: ProductStatus.published,
        soldOut: Boolean(p.soldOut),
        variants: {
          create: p.variants.map((v) => ({
            type: p.variantType,
            label: v.label,
            value: v.id,
            stockQty: v.stock,
          })),
        },
      },
    });
  }

  console.log(`Seeded ${catalogProducts.length} products.`);
}

const CONTENT_PAGES = [
  {
    slug: "atelier-story",
    title: "The Atelier",
    body: `Each piece passes through few hands, and slowly. We keep the bench small on purpose — a single gilder, a single setter, the same eye from wax to polish. What takes longer, we let take longer.

Stones are chosen before settings are drawn, never the other way round. Every design is made ten at a time, numbered by hand, and sold only here. The case waits for the piece, not the piece for the case — that is the only luxury we insist on.`,
  },
  {
    slug: "materials",
    title: "Materials",
    body: `Recycled 18k gold, sterling silver, freshwater pearls, and stones bought from named cutters. Nothing plated, nothing hollow. If a material cannot age well, it does not enter the atelier.

We keep our supply chain short enough to know it by name — the caster, the setter, the gilder — and we favor materials that darken and soften with wear rather than ones that need to be kept new.`,
  },
  {
    slug: "shipping-returns",
    title: "Shipping & Returns",
    body: `Every order ships insured and signed-for, in its own velvet case. Once an order leaves the atelier you will receive a note with the carrier and tracking number.

Thirty days to be certain — unworn pieces, in their original case, may return to the atelier for a full refund. Write to us and we will arrange collection; there is no restocking fee and no rush.`,
  },
];

async function seedContent() {
  for (const page of CONTENT_PAGES) {
    await prisma.contentPage.upsert({
      where: { slug: page.slug },
      update: { title: page.title, body: page.body },
      create: page,
    });
  }
  console.log(`Seeded ${CONTENT_PAGES.length} content pages.`);
}

async function seedSettings() {
  await prisma.settings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, shippingAmount: 0 },
  });
  console.log("Seeded settings (shippingAmount = 0 / free).");
}

async function main() {
  await seedProducts();
  await seedContent();
  await seedSettings();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

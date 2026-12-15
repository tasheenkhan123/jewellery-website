import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { createOrderFromCheckoutSession, type CreateOrderInput } from "@/lib/orders";

// ---------------------------------------------------------------------------
// Integration tests: real Postgres (a Neon test branch, see TEST_DATABASE_URL).
// Run with `npm run test:int`. They prove what the in-memory fake can't:
// what happens when two transactions really run at the same time.
// ---------------------------------------------------------------------------

// Unique per run, so we only ever touch (and clean up) rows this run created.
const RUN = `int-${Date.now().toString(36)}`;
let productId: string;
let variantId: string;

async function setStock(stockQty: number) {
  await prisma.variant.update({ where: { id: variantId }, data: { stockQty } });
}

async function getStock() {
  return (await prisma.variant.findUniqueOrThrow({ where: { id: variantId } })).stockQty;
}

/**
 * A meeting point for N concurrent tasks: each awaits it, and nobody continues
 * until all N have arrived. Used to force the worst-case interleaving
 * (everyone has read the stock before anyone writes), so the test is not luck.
 */
function barrier(n: number) {
  let arrived = 0;
  let release!: () => void;
  const allArrived = new Promise<void>((resolve) => (release = resolve));
  return async () => {
    arrived += 1;
    if (arrived === n) release();
    await allArrived;
  };
}

function buyer(n: number): CreateOrderInput {
  return {
    stripeSessionId: `${RUN}-cs-${n}-${Math.random().toString(36).slice(2, 8)}`,
    userId: null,
    buyerEmail: `buyer${n}@example.com`,
    shippingName: `Buyer ${n}`,
    shippingAddress: null,
    subtotal: 12000,
    shippingAmount: 0,
    total: 12000,
    lineItems: [
      {
        productId,
        variantId,
        nameSnapshot: "Race Test Ring",
        variantLabelSnapshot: "US 7",
        priceSnapshot: 12000,
        qty: 1,
      },
    ],
  };
}

beforeAll(async () => {
  const product = await prisma.product.create({
    data: {
      slug: `${RUN}-ring`,
      caseNo: "TEST",
      name: "Race Test Ring",
      category: "rings",
      description: "Created by orders.int.test.ts; deleted after the run.",
      basePrice: 12000,
      image: "/photos/test.jpg",
      variantType: "ring_size",
      status: "draft", // never visible in the shop
      variants: { create: { type: "ring_size", label: "US 7", value: "7", stockQty: 1 } },
    },
    include: { variants: true },
  });
  productId = product.id;
  variantId = product.variants[0].id;
});

beforeEach(async () => {
  await prisma.order.deleteMany({ where: { stripeSessionId: { startsWith: RUN } } });
});

afterAll(async () => {
  // Orders first (their line items reference the variant), then the product (cascades to variants).
  await prisma.order.deleteMany({ where: { stripeSessionId: { startsWith: RUN } } });
  await prisma.product.deleteMany({ where: { slug: { startsWith: RUN } } });
  await prisma.$disconnect();
});

describe("the race, shown directly on Postgres", () => {
  it("BUG (old approach): read stock, check it, write it back -> both buyers get the last item", async () => {
    await setStock(1);
    const bothHaveRead = barrier(2);

    // The old logic: SELECT the stock, decide in JavaScript, UPDATE with a new absolute value.
    const readCheckWrite = () =>
      prisma.$transaction(async (tx) => {
        const { stockQty } = await tx.variant.findUniqueOrThrow({ where: { id: variantId } });
        await bothHaveRead(); // both buyers now hold stockQty = 1
        if (stockQty < 1) return "sold out";
        await tx.variant.update({ where: { id: variantId }, data: { stockQty: stockQty - 1 } });
        return "got it";
      });

    const results = await Promise.all([readCheckWrite(), readCheckWrite()]);

    // Lost update: both "won", and stock says 0 even though 2 were sold.
    expect(results).toEqual(["got it", "got it"]);
    expect(await getStock()).toBe(0);
  });

  it("FIX: atomic conditional UPDATE (WHERE stockQty >= 1) -> exactly one buyer gets it", async () => {
    await setStock(1);
    const bothReady = barrier(2);

    const atomicTake = () =>
      prisma.$transaction(async (tx) => {
        await bothReady(); // same worst case: both start the UPDATE together
        const { count } = await tx.variant.updateMany({
          where: { id: variantId, stockQty: { gte: 1 } },
          data: { stockQty: { decrement: 1 } },
        });
        return count === 1 ? "got it" : "sold out";
      });

    const results = await Promise.all([atomicTake(), atomicTake()]);

    expect(results.sort()).toEqual(["got it", "sold out"]);
    expect(await getStock()).toBe(0);
  });
});

describe("createOrderFromCheckoutSession under concurrency", () => {
  it("two buyers, one ring left -> one Paid order, one NeedsRefund order, stock 0", async () => {
    await setStock(1);

    const results = await Promise.all([createOrderFromCheckoutSession(buyer(1)), createOrderFromCheckoutSession(buyer(2))]);

    const statuses = results.map((r) => r.order.fulfillmentStatus).sort();
    expect(statuses).toEqual(["NeedsRefund", "Paid"]);
    expect(results.every((r) => r.created && r.order.paymentStatus === "paid")).toBe(true); // both paid, both recorded
    expect(await getStock()).toBe(0); // never negative
  });

  it("five buyers, two rings left -> exactly two Paid, three NeedsRefund", async () => {
    await setStock(2);

    const results = await Promise.all([1, 2, 3, 4, 5].map((n) => createOrderFromCheckoutSession(buyer(n))));

    const paid = results.filter((r) => r.order.fulfillmentStatus === "Paid");
    const needsRefund = results.filter((r) => r.order.fulfillmentStatus === "NeedsRefund");
    expect(paid).toHaveLength(2);
    expect(needsRefund).toHaveLength(3);
    expect(await getStock()).toBe(0);
  });
});

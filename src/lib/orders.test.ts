import { beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// A tiny in-memory fake of the Prisma client.
//
// It only implements the calls createOrderFromCheckoutSession makes:
//   $transaction, order.findUnique/create/update, variant.updateMany.
// `vi.hoisted` is needed because vi.mock() is moved to the top of the file, above
// normal variables, so anything the mock uses must be created in a hoisted block.
// ---------------------------------------------------------------------------
const fake = vi.hoisted(() => {
  type FakeOrder = { id: string; stripeSessionId: string; number: string; lineItems: unknown[] };
  const db = {
    orders: [] as FakeOrder[],
    variants: new Map<string, { id: string; stockQty: number }>(),
  };

  const client = {
    order: {
      findUnique: async ({ where }: { where: { stripeSessionId: string } }) =>
        db.orders.find((o) => o.stripeSessionId === where.stripeSessionId) ?? null,
      create: async ({ data }: { data: Record<string, unknown> & { lineItems: { create: unknown[] } } }) => {
        const order = {
          ...data,
          id: `order_${db.orders.length + 1}`,
          lineItems: data.lineItems.create,
        } as FakeOrder;
        db.orders.push(order);
        return order;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const order = db.orders.find((o) => o.id === where.id)!;
        Object.assign(order, data);
        return order;
      },
    },
    variant: {
      // Mimics the atomic conditional update:
      //   UPDATE ... SET stockQty = stockQty - n WHERE id = ? AND stockQty >= n
      // Returns how many rows matched (0 or 1), like Prisma's updateMany.
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; stockQty: { gte: number } };
        data: { stockQty: { decrement: number } };
      }) => {
        const variant = db.variants.get(where.id);
        if (!variant || variant.stockQty < where.stockQty.gte) return { count: 0 };
        variant.stockQty -= data.stockQty.decrement;
        return { count: 1 };
      },
    },
    // A real transaction would roll back on error. The fake just runs the callback
    // with the same client, which is enough to test the "already exists?" logic.
    // It runs calls one after another, so it can't show a race: that is what
    // orders.int.test.ts (real Postgres) is for.
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(client),
  };

  return { db, client };
});

vi.mock("@/lib/prisma", () => ({ prisma: fake.client }));

import { createOrderFromCheckoutSession, type CreateOrderInput } from "@/lib/orders";

function checkoutInput(stripeSessionId: string, qty = 1): CreateOrderInput {
  return {
    stripeSessionId,
    userId: null,
    buyerEmail: "buyer@example.com",
    shippingName: "Test Buyer",
    shippingAddress: null,
    subtotal: 12000,
    shippingAmount: 0,
    total: 12000,
    lineItems: [
      {
        productId: "prod_ring",
        variantId: "var_ring_7",
        nameSnapshot: "Test Ring",
        variantLabelSnapshot: "US 7",
        priceSnapshot: 12000,
        qty,
      },
    ],
  };
}

describe("createOrderFromCheckoutSession", () => {
  beforeEach(() => {
    fake.db.orders.length = 0;
    fake.db.variants.clear();
    fake.db.variants.set("var_ring_7", { id: "var_ring_7", stockQty: 5 });
  });

  it("creates one paid order and lowers stock", async () => {
    const result = await createOrderFromCheckoutSession(checkoutInput("cs_test_1", 2));

    expect(result.created).toBe(true);
    expect(result.order).toMatchObject({
      stripeSessionId: "cs_test_1",
      paymentStatus: "paid",
      fulfillmentStatus: "Paid",
    });
    expect(result.order.number).toMatch(/^V-[0-9A-Z]+$/);
    expect(fake.db.orders).toHaveLength(1);
    expect(fake.db.variants.get("var_ring_7")!.stockQty).toBe(3);
  });

  it("same Stripe session twice -> one order, stock lowered once (idempotency)", async () => {
    // Stripe can deliver the same webhook more than once (retries, timeouts).
    const first = await createOrderFromCheckoutSession(checkoutInput("cs_test_dup", 1));
    const second = await createOrderFromCheckoutSession(checkoutInput("cs_test_dup", 1));

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.order.id).toBe(first.order.id); // the existing order is returned
    expect(fake.db.orders).toHaveLength(1);
    expect(fake.db.variants.get("var_ring_7")!.stockQty).toBe(4); // 5 - 1, not 5 - 2
  });

  it("different Stripe sessions -> separate orders", async () => {
    await createOrderFromCheckoutSession(checkoutInput("cs_test_a"));
    await createOrderFromCheckoutSession(checkoutInput("cs_test_b"));

    expect(fake.db.orders).toHaveLength(2);
    expect(fake.db.variants.get("var_ring_7")!.stockQty).toBe(3);
  });

  it("not enough stock -> order still recorded (it was paid), marked NeedsRefund, stock never negative", async () => {
    const result = await createOrderFromCheckoutSession(checkoutInput("cs_test_short", 6)); // only 5 in stock

    expect(result.created).toBe(true);
    expect(result.order).toMatchObject({ paymentStatus: "paid", fulfillmentStatus: "NeedsRefund" });
    expect(result.shortLines).toHaveLength(1);
    expect(fake.db.orders).toHaveLength(1);
    expect(fake.db.variants.get("var_ring_7")!.stockQty).toBe(5); // untouched, not clamped to 0
  });

  it("one short line in a multi-item order -> other lines keep their stock, order NeedsRefund", async () => {
    fake.db.variants.set("var_chain_18", { id: "var_chain_18", stockQty: 0 });
    const input = checkoutInput("cs_test_mixed", 1);
    input.lineItems.push({ ...input.lineItems[0], variantId: "var_chain_18", nameSnapshot: "Test Chain" });

    const result = await createOrderFromCheckoutSession(input);

    expect(result.order).toMatchObject({ fulfillmentStatus: "NeedsRefund" });
    expect(result.shortLines.map((li) => li.variantId)).toEqual(["var_chain_18"]);
    expect(fake.db.variants.get("var_ring_7")!.stockQty).toBe(4); // the ring was still taken
    expect(fake.db.variants.get("var_chain_18")!.stockQty).toBe(0);
  });
});

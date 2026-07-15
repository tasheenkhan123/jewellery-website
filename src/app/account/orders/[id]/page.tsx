import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBuyerSession } from "@/lib/buyer-guard";
import { getOrder } from "@/lib/orders";

export const metadata = { title: "Order Detail — VESPER" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireBuyerSession();
  const order = await getOrder(id);

  // Ownership check — an order id belonging to another buyer must 404, not
  // render, even if that buyer guesses/enumerates the id.
  if (!order || order.userId !== session.userId) notFound();

  return (
    <div>
      <span className="label">Order confirmed</span>
      <h1 className="title" style={{ marginTop: "0.5rem" }}>
        No. {order.number}
      </h1>
      <p style={{ marginTop: "0.5rem" }}>
        {new Date(order.createdAt).toLocaleDateString("en-IE", { year: "numeric", month: "long", day: "numeric" })} ·{" "}
        {order.fulfillmentStatus}
        {order.trackingNumber ? ` · ${order.carrier ?? ""} tracking ${order.trackingNumber}` : ""}
      </p>

      <div className="accordion" style={{ marginTop: "2.5rem" }}>
        <details open>
          <summary>Order summary</summary>
          <div className="body">
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.5rem" }}>
              {order.lineItems.map((li) => (
                <li key={li.id} className="card-row">
                  <span>
                    {li.nameSnapshot}
                    {li.variantLabelSnapshot ? ` — ${li.variantLabelSnapshot}` : ""} × {li.qty}
                  </span>
                  <span>{formatPrice(li.priceSnapshot * li.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="card-row" style={{ marginTop: "1rem" }}>
              <span>Shipping</span>
              <span>{formatPrice(order.shippingAmount)}</span>
            </div>
            <div className="card-row" style={{ marginTop: "0.5rem" }}>
              <span className="label">Total</span>
              <span className="price">{formatPrice(order.total)}</span>
            </div>
          </div>
        </details>
      </div>

      <Link href="/account/orders" className="btn btn--ghost" style={{ marginTop: "2.5rem" }}>
        Back to orders
      </Link>
    </div>
  );
}

import Link from "next/link";
import { getOrderByStripeSessionId } from "@/lib/orders";

export const metadata = { title: "Thank You — VESPER" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const order = session_id ? await getOrderByStripeSessionId(session_id) : null;

  return (
    <main className="container" style={{ paddingTop: "9rem", paddingBottom: "var(--section-gap)" }}>
      <div style={{ maxWidth: "42rem" }}>
        <span className="label">Order confirmed</span>
        <h1 className="display" style={{ fontSize: "clamp(2.25rem, 6vw, 4rem)", marginTop: "1rem" }}>
          Thank you.
        </h1>

        {order ? (
          <>
            <p className="lead" style={{ marginTop: "1.5rem" }}>
              Your order <strong>No. {order.number}</strong> is confirmed. A confirmation has been sent to{" "}
              {order.buyerEmail}.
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
          </>
        ) : (
          <p className="lead" style={{ marginTop: "1.5rem" }}>
            Your payment is confirmed. A confirmation email is on its way — this page just couldn&apos;t find the
            order details to show here.
          </p>
        )}

        <Link href="/collection" className="btn btn--ghost" style={{ marginTop: "2.5rem" }}>
          Continue browsing
        </Link>
      </div>
    </main>
  );
}

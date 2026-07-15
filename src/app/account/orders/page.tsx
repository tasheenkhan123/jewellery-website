import Link from "next/link";
import { requireBuyerSession } from "@/lib/buyer-guard";
import { getOrdersByUserId } from "@/lib/orders";

export const metadata = { title: "My Orders — VESPER" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function AccountOrdersPage() {
  const session = await requireBuyerSession();
  const orders = await getOrdersByUserId(session.userId);

  return (
    <div>
      <span className="label">Orders</span>
      <h1 className="title" style={{ marginTop: "0.5rem" }}>
        Your orders
      </h1>

      {orders.length === 0 ? (
        <div style={{ marginTop: "1.5rem" }}>
          <p className="account-empty">No orders yet.</p>
          <Link href="/collection" className="btn btn--ghost">
            Browse the collection
          </Link>
        </div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, marginTop: "1.5rem" }}>
          {orders.map((order) => (
            <li key={order.id} className="account-order-row">
              <div>
                <Link href={`/account/orders/${order.id}`} style={{ color: "var(--gold)" }}>
                  No. {order.number}
                </Link>
                <p style={{ fontSize: "0.8125rem", marginTop: "0.25rem" }}>
                  {new Date(order.createdAt).toLocaleDateString("en-IE", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}{" "}
                  · {order.fulfillmentStatus}
                </p>
              </div>
              <span className="price" style={{ fontSize: "1.0625rem" }}>
                {formatPrice(order.total)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

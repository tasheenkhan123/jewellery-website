import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-guard";
import { getOrder } from "@/lib/orders";
import { markShippedAction, setStatusAction } from "../actions";

export const metadata = { title: "Order — VESPER Admin" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

type StripeAddress = {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
};

function parseAddress(raw: string | null): StripeAddress | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession();
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const address = parseAddress(order.shippingAddress);
  const markShippedWithId = markShippedAction.bind(null, id);
  const setStatusWithId = setStatusAction.bind(null, id);

  return (
    <>
      <div className="admin-header">
        <h1 className="title" style={{ fontSize: "1.75rem" }}>
          Order {order.number}
        </h1>
        <span className="admin-badge">{order.fulfillmentStatus}</span>
      </div>

      <div className="admin-grid admin-grid--2">
        <section className="admin-card">
          <h2 className="label" style={{ marginBottom: "1rem" }}>
            Line items
          </h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Piece</th>
                  <th>Qty</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {order.lineItems.map((li) => (
                  <tr key={li.id}>
                    <td>
                      {li.nameSnapshot}
                      {li.variantLabelSnapshot ? ` — ${li.variantLabelSnapshot}` : ""}
                    </td>
                    <td>{li.qty}</td>
                    <td>{formatPrice(li.priceSnapshot * li.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: "1.25rem", display: "grid", gap: "0.375rem" }}>
            <div className="card-row">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="card-row">
              <span>Shipping</span>
              <span>{formatPrice(order.shippingAmount)}</span>
            </div>
            <div className="card-row">
              <span className="label">Total</span>
              <span className="price">{formatPrice(order.total)}</span>
            </div>
          </div>
        </section>

        <section className="admin-card">
          <h2 className="label" style={{ marginBottom: "1rem" }}>
            Buyer &amp; shipping
          </h2>
          <p>{order.buyerEmail}</p>
          {order.shippingName && <p style={{ marginTop: "0.5rem" }}>{order.shippingName}</p>}
          {address && (
            <p style={{ marginTop: "0.25rem" }}>
              {[address.line1, address.line2].filter(Boolean).join(", ")}
              <br />
              {[address.city, address.state, address.postal_code].filter(Boolean).join(", ")}
              <br />
              {address.country}
            </p>
          )}
          {order.trackingNumber && (
            <p style={{ marginTop: "1rem" }}>
              <span className="label label--quiet">Tracking</span>
              <br />
              {order.carrier} — {order.trackingNumber}
            </p>
          )}
        </section>
      </div>

      <div className="admin-grid admin-grid--2" style={{ marginTop: "1.5rem" }}>
        <section className="admin-card">
          <h2 className="label" style={{ marginBottom: "1rem" }}>
            Mark shipped
          </h2>
          <form action={markShippedWithId} className="admin-form">
            <div className="admin-field">
              <label htmlFor="carrier">Carrier</label>
              <input id="carrier" name="carrier" type="text" defaultValue={order.carrier ?? ""} required />
            </div>
            <div className="admin-field">
              <label htmlFor="trackingNumber">Tracking number</label>
              <input
                id="trackingNumber"
                name="trackingNumber"
                type="text"
                defaultValue={order.trackingNumber ?? ""}
                required
              />
            </div>
            <div className="admin-actions">
              <button type="submit" className="btn">
                Mark shipped &amp; email buyer
              </button>
            </div>
          </form>
        </section>

        <section className="admin-card">
          <h2 className="label" style={{ marginBottom: "1rem" }}>
            Fulfillment status
          </h2>
          <form action={setStatusWithId} className="admin-form">
            <div className="admin-field">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" defaultValue={order.fulfillmentStatus}>
                <option value="Paid">Paid</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <p style={{ fontSize: "0.8125rem", color: "var(--ink-muted)" }}>
              Refunds are processed in the Stripe dashboard (FR-6.5) — update the status here to match.
            </p>
            <div className="admin-actions">
              <button type="submit" className="btn btn--ghost">
                Update status
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}

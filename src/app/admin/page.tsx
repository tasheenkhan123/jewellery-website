import Link from "next/link";
import { requireAdminSession } from "@/lib/admin-guard";
import { recentOrders, lowStockVariants } from "@/lib/orders";

export const metadata = { title: "Dashboard — VESPER Admin" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function AdminDashboardPage() {
  await requireAdminSession();
  const [orders, lowStock] = await Promise.all([recentOrders(8), lowStockVariants(2)]);

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "2rem" }}>
        Dashboard
      </h1>

      <div className="admin-grid admin-grid--2">
        <section className="admin-card">
          <div className="admin-header" style={{ marginBottom: "1.25rem" }}>
            <h2 className="label">Recent orders</h2>
            <Link href="/admin/orders" className="label" style={{ color: "var(--gold)" }}>
              View all
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="admin-empty">No orders yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Buyer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`}>{o.number}</Link>
                      </td>
                      <td>{o.buyerEmail}</td>
                      <td>{formatPrice(o.total)}</td>
                      <td>
                        <span className="admin-badge">{o.fulfillmentStatus}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-header" style={{ marginBottom: "1.25rem" }}>
            <h2 className="label">Low stock</h2>
            <Link href="/admin/products" className="label" style={{ color: "var(--gold)" }}>
              Manage products
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="admin-empty">Nothing running low.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Piece</th>
                    <th>Variant</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <Link href={`/admin/products/${v.product.id}`}>{v.product.name}</Link>
                      </td>
                      <td>{v.label}</td>
                      <td>
                        <span className={`admin-badge ${v.stockQty === 0 ? "admin-badge--gold" : ""}`}>
                          {v.stockQty}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

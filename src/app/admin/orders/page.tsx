import Link from "next/link";
import { requireAdminSession } from "@/lib/admin-guard";
import { listOrders } from "@/lib/orders";
import { FulfillmentStatus } from "@/generated/prisma/enums";
import { isEnumValue } from "@/lib/enums";

export const metadata = { title: "Orders — VESPER Admin" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

const STATUSES = ["all", ...Object.values(FulfillmentStatus)] as const;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminSession();
  const { status } = await searchParams;
  const filter = isEnumValue(FulfillmentStatus, status) ? status : undefined;
  const active = filter ?? "all";
  const orders = await listOrders(filter);

  return (
    <>
      <div className="admin-header">
        <h1 className="title" style={{ fontSize: "1.75rem" }}>
          Orders
        </h1>
      </div>

      <ul className="filters" style={{ marginTop: 0 }}>
        {STATUSES.map((s) => (
          <li key={s}>
            <Link
              href={s === "all" ? "/admin/orders" : `/admin/orders?status=${s}`}
              aria-current={active === s ? "true" : undefined}
            >
              {s === "all" ? "All" : s}
            </Link>
          </li>
        ))}
      </ul>

      {orders.length === 0 ? (
        <p className="admin-empty">No orders in this view.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Buyer</th>
                <th>Items</th>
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
                  <td>{o.createdAt.toLocaleDateString("en-IE")}</td>
                  <td>{o.buyerEmail}</td>
                  <td>{o.lineItems.reduce((sum, li) => sum + li.qty, 0)}</td>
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
    </>
  );
}

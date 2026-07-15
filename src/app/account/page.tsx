import Link from "next/link";
import { requireBuyerSession } from "@/lib/buyer-guard";
import { prisma } from "@/lib/prisma";
import { getOrdersByUserId } from "@/lib/orders";
import { getWishlistSlugs } from "@/lib/wishlist";

export const metadata = { title: "My Account — VESPER" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; resent?: string }>;
}) {
  const { verified, resent } = await searchParams;
  const session = await requireBuyerSession();
  const [user, orders, wishlistSlugs] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId } }),
    getOrdersByUserId(session.userId),
    getWishlistSlugs(session.userId),
  ]);

  const recentOrders = orders.slice(0, 3);

  return (
    <div>
      {verified && (
        <p className="form-msg form-msg--ok" style={{ marginBottom: "1.5rem" }} role="status">
          Email confirmed. Thank you.
        </p>
      )}
      {resent && !verified && (
        <p className="form-msg form-msg--ok" style={{ marginBottom: "1.5rem" }} role="status">
          Confirmation link sent again — check your inbox.
        </p>
      )}
      <div className="account-head">
        <div>
          <span className="label">Account</span>
          <h1 className="title" style={{ marginTop: "0.5rem" }}>
            {user?.name ? `Welcome, ${user.name}` : "Welcome"}
          </h1>
          <p style={{ marginTop: "0.5rem" }}>{user?.email}</p>
        </div>
      </div>

      <div className="split" style={{ marginTop: "2.5rem", gridTemplateColumns: "1fr 1fr", alignItems: "start" }}>
        <div>
          <div className="account-head">
            <span className="label label--quiet">Recent orders</span>
            <Link href="/account/orders" className="link-quiet">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="account-empty">No orders yet.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, marginTop: "1rem" }}>
              {recentOrders.map((order) => (
                <li key={order.id} className="account-order-row">
                  <Link href={`/account/orders/${order.id}`}>
                    No. {order.number} — {order.fulfillmentStatus}
                  </Link>
                  <span className="price" style={{ fontSize: "1.0625rem" }}>
                    {formatPrice(order.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <div className="account-head">
            <span className="label label--quiet">Wishlist</span>
            <Link href="/account/wishlist" className="link-quiet">
              View all
            </Link>
          </div>
          <p style={{ marginTop: "1rem" }}>
            {wishlistSlugs.length === 0
              ? "Nothing kept yet."
              : `${wishlistSlugs.length} piece${wishlistSlugs.length === 1 ? "" : "s"} kept.`}
          </p>
        </div>
      </div>
    </div>
  );
}

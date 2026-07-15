import Link from "next/link";
import { requireAdminSession } from "@/lib/admin-guard";
import { listAllProducts } from "@/lib/admin-products";
import { togglePublishAction, toggleSoldOutAction } from "./actions";

export const metadata = { title: "Products — VESPER Admin" };

function formatPrice(cents: number) {
  return `€${(cents / 100).toLocaleString("en-IE")}`;
}

export default async function AdminProductsPage() {
  await requireAdminSession();
  const products = await listAllProducts();

  return (
    <>
      <div className="admin-header">
        <h1 className="title" style={{ fontSize: "1.75rem" }}>
          Products
        </h1>
        <Link href="/admin/products/new" className="btn">
          New product
        </Link>
      </div>

      {products.length === 0 ? (
        <p className="admin-empty">No products yet.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Sold</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const totalStock = p.variants.reduce((sum, v) => sum + v.stockQty, 0);
                const published = p.status === "published";
                return (
                  <tr key={p.id}>
                    <td>{p.caseNo}</td>
                    <td>
                      <Link href={`/admin/products/${p.id}`}>{p.name}</Link>
                    </td>
                    <td>{p.category}</td>
                    <td>{formatPrice(p.basePrice)}</td>
                    <td>{totalStock}</td>
                    <td>
                      <form action={togglePublishAction.bind(null, p.id, !published)}>
                        <button
                          type="submit"
                          className={`admin-badge ${published ? "admin-badge--iris" : ""}`}
                          style={{ cursor: "pointer", border: "1px solid var(--hairline)" }}
                        >
                          {published ? "Published" : "Draft"}
                        </button>
                      </form>
                    </td>
                    <td>
                      <form action={toggleSoldOutAction.bind(null, p.id, !p.soldOut)}>
                        <button
                          type="submit"
                          className={`admin-badge ${p.soldOut ? "admin-badge--gold" : ""}`}
                          style={{ cursor: "pointer", border: "1px solid var(--hairline)" }}
                        >
                          {p.soldOut ? "Sold" : "Available"}
                        </button>
                      </form>
                    </td>
                    <td>
                      <Link href={`/admin/products/${p.id}`}>Edit</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

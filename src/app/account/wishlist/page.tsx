import Link from "next/link";
import { requireBuyerSession } from "@/lib/buyer-guard";
import { listWishlistProducts } from "@/lib/wishlist";
import { ProductCard } from "@/components/ProductCard";
import { Star } from "@/components/Star";

export const metadata = { title: "Wishlist — VESPER" };

export default async function AccountWishlistPage() {
  const session = await requireBuyerSession();
  const products = await listWishlistProducts(session.userId);

  return (
    <div>
      <div className="account-head">
        <div>
          <span className="label">Wishlist</span>
          <h1 className="title" style={{ marginTop: "0.5rem" }}>
            Kept <em>in mind.</em>
          </h1>
        </div>
        {products.length > 0 && (
          <span className="label label--quiet">
            {products.length} piece{products.length === 1 ? "" : "s"} kept
          </span>
        )}
      </div>

      {products.length === 0 ? (
        <div className="wish-empty">
          <Star size={22} />
          <p className="serif-line">Nothing kept yet.</p>
          <p>Mark a piece with the evening star and it will wait for you here.</p>
          <Link href="/collection" className="btn btn--ghost" style={{ marginTop: "0.5rem" }}>
            Browse the collection
          </Link>
        </div>
      ) : (
        <div className="grid" style={{ marginTop: "2.5rem" }}>
          {products.map((product) => (
            <ProductCard key={product.slug} product={product} saved />
          ))}
        </div>
      )}
    </div>
  );
}

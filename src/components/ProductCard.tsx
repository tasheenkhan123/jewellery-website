import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/catalog";
import { WishlistToggle } from "./WishlistToggle";

export function formatPrice(n: number) {
  return `€${n.toLocaleString("en-IE")}`;
}

/* Per-photo crops: keep off-brand frame edges (labels, marks) out of view — see assets/PHOTOGRAPHY.md */
const CROPS: Record<string, string> = {
  "/photos/product-baguette-band.jpg": "50% 85%",
  "/photos/product-ring-leaf-v2.jpg": "55% 40%",
};

export function ProductCard({ product, saved = false }: { product: Product; saved?: boolean }) {
  return (
    <div className={`card ${product.soldOut ? "card--sold" : ""}`}>
      <Link href={`/piece/${product.slug}`} className="card-link">
        <figure className="beam beam--soft">
          <Image
            src={product.image}
            alt={product.name}
            width={720}
            height={900}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            style={{ objectPosition: CROPS[product.image] }}
          />
        </figure>
        <div className="card-meta">
          <span className="label">No. {product.caseNo}</span>
          <div className="card-row">
            <span className="card-name">{product.name}</span>
            {product.soldOut ? (
              <span className="sold-flag">Sold</span>
            ) : (
              <span className="price">{formatPrice(product.price)}</span>
            )}
          </div>
        </div>
      </Link>
      <WishlistToggle slug={product.slug} initialSaved={saved} />
    </div>
  );
}

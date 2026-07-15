import Image from "next/image";
import { notFound } from "next/navigation";
import { getProduct, getProducts } from "@/lib/store";
import { ProductCard, formatPrice } from "@/components/ProductCard";
import { AddToCase } from "@/components/AddToCase";
import { StarPivot } from "@/components/Star";
import { WishlistToggle } from "@/components/WishlistToggle";
import { getBuyerSession } from "@/lib/buyer-guard";
import { getWishlistSlugs, isWishlistedBySlug } from "@/lib/wishlist";

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

const NUMBER_WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/* Edition made felt: factual stock, stated like a print edition — never urgency. */
function editionLine(product: { variants: { stock: number }[] }) {
  const remaining = Math.min(10, product.variants.reduce((sum, v) => sum + v.stock, 0));
  if (remaining >= 10) return "An edition of ten";
  if (remaining === 1) return "One of ten remains";
  return `${NUMBER_WORDS[remaining][0].toUpperCase()}${NUMBER_WORDS[remaining].slice(1)} of ten remain`;
}

export default async function PiecePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const products = await getProducts();
  const related = products.filter((p) => p.slug !== product.slug && p.category === product.category).slice(0, 3);
  const others = related.length > 0 ? related : products.filter((p) => p.slug !== product.slug).slice(0, 3);

  const session = await getBuyerSession();
  const [mainSaved, savedSlugs] = session
    ? await Promise.all([isWishlistedBySlug(session.userId, product.slug), getWishlistSlugs(session.userId)])
    : [false, [] as string[]];

  return (
    <main className="container" style={{ paddingTop: "clamp(6rem, 13vh, 8rem)" }}>
      <div className="pdp">
        <figure className="beam pdp-figure">
          <Image
            src={product.image}
            alt={product.name}
            width={1100}
            height={1375}
            priority
            sizes="(min-width: 900px) 55vw, 100vw"
          />
        </figure>
        <div className="pdp-meta">
          <span className="label">No. {product.caseNo} — {product.category}</span>
          <h1 className="title">{product.name}</h1>
          {!product.soldOut && (
            <>
              <span className="price">{formatPrice(product.price)}</span>
              <span className="label label--quiet">{editionLine(product)}</span>
            </>
          )}
          <p>{product.description}</p>
          <AddToCase product={product} />
          <WishlistToggle slug={product.slug} initialSaved={mainSaved} variant="line" />
          <div className="accordion">
            <details>
              <summary>Materials</summary>
              <p className="body">Recycled 18k gold and responsibly sourced stones, finished by hand in the atelier. Each piece is numbered and accompanied by its own case.</p>
            </details>
            <details>
              <summary>Shipping &amp; returns</summary>
              <p className="body">Insured, signed-for delivery in its velvet case. Thirty days to be certain — unworn pieces may return to the atelier.</p>
            </details>
          </div>
        </div>
      </div>

      <StarPivot />

      <section aria-labelledby="related-title" style={{ marginBottom: "var(--section-gap)" }}>
        <h2 className="title" id="related-title" style={{ fontSize: "1.5rem" }}>Also after dusk</h2>
        <div className="grid" style={{ marginTop: "2.5rem" }}>
          {others.map((p) => (
            <ProductCard key={p.slug} product={p} saved={savedSlugs.includes(p.slug)} />
          ))}
        </div>
      </section>
    </main>
  );
}

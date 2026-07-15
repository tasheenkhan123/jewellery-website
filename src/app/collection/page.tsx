import { getProducts, type Category } from "@/lib/store";
import { CollectionBrowser } from "@/components/CollectionBrowser";
import { getBuyerSession } from "@/lib/buyer-guard";
import { getWishlistSlugs } from "@/lib/wishlist";

const VALID: (Category | "all")[] = ["all", "rings", "necklaces", "earrings"];

export const metadata = { title: "The Collection — VESPER" };

export default async function CollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const products = await getProducts();
  const initial = VALID.includes(category as Category) ? (category as Category) : "all";
  const session = await getBuyerSession();
  const savedSlugs = session ? await getWishlistSlugs(session.userId) : [];

  return (
    <main className="container" style={{ paddingTop: "clamp(6.5rem, 15vh, 9rem)" }}>
      <CollectionBrowser products={products} initialCategory={initial} savedSlugs={savedSlugs} />
    </main>
  );
}

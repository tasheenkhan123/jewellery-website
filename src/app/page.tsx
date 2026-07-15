import Image from "next/image";
import Link from "next/link";
import { getProducts } from "@/lib/store";
import { ProductCard } from "@/components/ProductCard";
import { StarPivot } from "@/components/Star";
import { getBuyerSession } from "@/lib/buyer-guard";
import { getWishlistSlugs } from "@/lib/wishlist";

export default async function Home() {
  const products = await getProducts();
  const featured = products.filter((p) => ["solstice", "hesper", "umbra"].includes(p.slug));
  const session = await getBuyerSession();
  const savedSlugs = session ? await getWishlistSlugs(session.userId) : [];
  return (
    <main>
      <div className="hero-band">
      <section className="hero-split container" aria-label="Welcome">
        <div className="hero-copy">
          <p className="label rise d1">Fine jewelry · ten numbered pieces</p>
          <h1 className="display hero-headline">
            Worn once, <em>remembered always.</em>
          </h1>
          <p className="lead rise d3" style={{ maxWidth: "40ch" }}>
            Rings, necklaces and earrings from a small atelier — each design made
            ten at a time, numbered by hand, and sold only here.
          </p>
          <div className="rise d4" style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <Link href="/collection" className="btn">Shop the collection</Link>
            <Link href="/atelier" className="btn btn--ghost">Our story</Link>
          </div>
        </div>
        <div className="hero-stack">
          <figure className="beam hero-plate">
            <Image
              src="/photos/hero-case-in-foliage.jpg"
              alt="An open ring case glowing among dark leaves"
              fill
              priority
              sizes="(min-width: 900px) 54vw, 100vw"
              style={{ objectFit: "cover", objectPosition: "52% 78%" }}
            />
          </figure>
          <figure className="beam hero-plate-b rise d4">
            <Image
              src="/photos/still-case-pearls.jpg"
              alt="Pearls spilling from an engraved silver case"
              fill
              sizes="24vw"
              style={{ objectFit: "cover" }}
            />
          </figure>
        </div>
      </section>

      <div className="container">
        <ul className="hero-meta rise d4">
          <li><span className="n">i.</span><span className="t">Handmade in the atelier</span></li>
          <li><span className="n">ii.</span><span className="t">Ten of each design, numbered</span></li>
          <li><span className="n">iii.</span><span className="t">Insured worldwide delivery</span></li>
        </ul>
      </div>
      </div>

      <section className="section container" aria-labelledby="featured-title">
        <div data-reveal>
          <h2 className="title" id="featured-title">The Collection</h2>
          <p style={{ marginTop: "1rem" }}>
            Ten pieces, kept small on purpose. Each is numbered, made in the atelier, and sold only here.
          </p>
        </div>
        <div className="grid" style={{ marginTop: "3rem" }} data-reveal-stagger>
          {featured.map((p) => (
            <ProductCard key={p.slug} product={p} saved={savedSlugs.includes(p.slug)} />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: "4rem" }} data-reveal>
          <Link href="/collection" className="btn btn--ghost">View all ten pieces</Link>
        </div>
      </section>

      <StarPivot />

      <section className="break" aria-label="Editorial">
        <div className="break-media" aria-hidden="true">
          <Image
            src="/photos/editorial-pendant-dusk-v2.jpg"
            alt=""
            fill
            sizes="100vw"
            style={{ objectFit: "cover" }}
          />
        </div>
        <div className="container break-line" data-reveal>
          <p style={{ fontFamily: "var(--font-display)", fontStyle: "italic", color: "inherit", letterSpacing: "0.01em", fontSize: "clamp(1.375rem, 3vw, 2rem)" }}>
            The hour after sunset is ours.
          </p>
        </div>
      </section>

      <section className="section container split" aria-labelledby="atelier-title">
        <figure className="beam" data-reveal>
          <Image
            src="/photos/hero-rings-on-leaf.jpg"
            alt="Two silver bands resting in the vein of a moss-dark leaf"
            width={900}
            height={1125}
          />
        </figure>
        <div data-reveal>
          <h2 className="title" id="atelier-title">The Atelier</h2>
          <p style={{ marginTop: "1.5rem" }}>
            Every VESPER piece is finished by hand and kept the way it should be kept —
            in the dark, on velvet, waiting for an occasion.
          </p>
          <Link href="/atelier" className="btn btn--ghost" style={{ marginTop: "2.5rem" }}>
            Read our story
          </Link>
        </div>
      </section>
    </main>
  );
}

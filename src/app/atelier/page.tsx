import Image from "next/image";
import Link from "next/link";
import { StarPivot } from "@/components/Star";

export const metadata = { title: "The Atelier — VESPER" };

export default function AtelierPage() {
  return (
    <main>
      <section className="hero hero--tall">
        <div className="hero-media" aria-hidden="true">
          <Image src="/photos/texture-gold-curves.jpg" alt="" fill priority sizes="100vw" style={{ objectFit: "cover", objectPosition: "50% 50%" }} />
        </div>
        <div className="container hero-copy">
          <p className="label">The maison</p>
          <h1 className="display" style={{ marginTop: "1.5rem" }}>The Atelier</h1>
        </div>
      </section>

      <section className="section container split">
        <div>
          <h2 className="title">Few hands, and slowly</h2>
          <p style={{ marginTop: "1.5rem" }}>
            Each piece passes through few hands, and slowly. We keep the bench small on purpose — a single
            gilder, a single setter, the same eye from wax to polish. What takes longer, we let take longer.
          </p>
          <p style={{ marginTop: "1rem" }}>
            Stones are chosen before settings are drawn, never the other way round. The case waits for the
            piece, not the piece for the case. This is the only luxury we insist on.
          </p>
        </div>
        <figure className="beam beam--soft">
          <Image src="/photos/still-amber-evening.jpg" alt="A chain and square earrings beside an amber glass bottle in evening sun" width={900} height={1125} />
        </figure>
      </section>

      <StarPivot />

      <section className="section container split" id="materials">
        <figure className="beam beam--soft">
          <Image src="/photos/texture-cracked-gold.jpg" alt="Crackled gilded surface, macro" width={900} height={1125} />
        </figure>
        <div>
          <h2 className="title">Materials</h2>
          <p style={{ marginTop: "1.5rem" }}>
            Recycled 18k gold, sterling silver, freshwater pearls, and stones bought from named cutters.
            Nothing plated, nothing hollow. If a material cannot age well, it does not enter the atelier.
          </p>
          <div id="certification" style={{ marginTop: "3rem" }}>
            <h2 className="title" style={{ fontSize: "1.5rem" }}>Certification &amp; hallmarks</h2>
            <p style={{ marginTop: "1rem" }}>
              Every piece carries the maison&apos;s star and the metal&apos;s hallmark, struck inside the band
              or clasp. Center stones arrive with an independent laboratory certificate, filed under the
              piece&apos;s number and included in its case.
            </p>
          </div>
          <div id="shipping" style={{ marginTop: "3rem" }}>
            <h2 className="title" style={{ fontSize: "1.5rem" }}>Shipping &amp; returns</h2>
            <p style={{ marginTop: "1rem" }}>
              Insured, signed-for delivery, worldwide. Thirty days to be certain — unworn pieces may return
              to the atelier for a full refund.
            </p>
          </div>
          <Link href="/collection" className="btn btn--ghost" style={{ marginTop: "2.5rem" }}>
            Enter the collection
          </Link>
        </div>
      </section>
    </main>
  );
}

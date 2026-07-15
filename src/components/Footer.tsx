import Link from "next/link";
import { Star } from "./Star";
import { HourLine } from "./HourLine";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p className="wordmark" style={{ gap: "1.25rem" }}>
          <Star size={26} />
          Vesper
        </p>
        <div className="footer-cols">
          <nav aria-label="Shop">
            <Link href="/collection">The Collection</Link><br />
            <Link href="/collection?category=rings">Rings</Link><br />
            <Link href="/collection?category=necklaces">Necklaces</Link><br />
            <Link href="/collection?category=earrings">Earrings</Link>
          </nav>
          <nav aria-label="About">
            <Link href="/atelier">Our Story</Link><br />
            <Link href="/atelier#materials">Materials</Link><br />
            <Link href="/atelier#certification">Certification &amp; Hallmarks</Link><br />
            <Link href="/atelier#shipping">Shipping &amp; Returns</Link>
          </nav>
        </div>
        <HourLine />
      </div>
    </footer>
  );
}

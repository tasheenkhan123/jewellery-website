import Link from "next/link";
import { Star } from "@/components/Star";

export const metadata = { title: "Not Found — VESPER" };

export default function NotFound() {
  return (
    <main className="container" style={{ paddingTop: "9rem", paddingBottom: "var(--section-gap)" }}>
      <div style={{ maxWidth: "42rem", textAlign: "center", margin: "0 auto" }}>
        <Star size={28} />
        <h1 className="display" style={{ fontSize: "clamp(2.25rem, 6vw, 4rem)", marginTop: "1.5rem" }}>
          This piece is not in the case.
        </h1>
        <Link href="/collection" className="btn btn--ghost" style={{ marginTop: "2.5rem" }}>
          Continue browsing
        </Link>
      </div>
    </main>
  );
}

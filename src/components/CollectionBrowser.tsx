"use client";

import { useMemo, useState } from "react";
import type { Product, Category } from "@/lib/store";
import { ProductCard } from "./ProductCard";

const CATEGORIES: { key: Category | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "rings", label: "Rings" },
  { key: "necklaces", label: "Necklaces" },
  { key: "earrings", label: "Earrings" },
];

export function CollectionBrowser({
  products,
  initialCategory,
  savedSlugs = [],
}: {
  products: Product[];
  initialCategory: Category | "all";
  savedSlugs?: string[];
}) {
  const [active, setActive] = useState<Category | "all">(initialCategory);
  const shown = active === "all" ? products : products.filter((p) => p.category === active);
  const savedSet = useMemo(() => new Set(savedSlugs), [savedSlugs]);

  const select = (key: Category | "all") => (e: React.MouseEvent) => {
    e.preventDefault();
    setActive(key);
    const url = key === "all" ? "/collection" : `/collection?category=${key}`;
    window.history.replaceState(null, "", url);
  };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "1rem 2rem", justifyContent: "space-between" }}>
        <h1 className="display" style={{ fontSize: "clamp(2.25rem, 6vw, 4rem)" }}>The Collection</h1>
        <span className="label label--quiet" aria-live="polite">{shown.length} pieces</span>
      </div>
      <ul className="filters">
        {CATEGORIES.map((c) => (
          <li key={c.key}>
            <a
              href={c.key === "all" ? "/collection" : `/collection?category=${c.key}`}
              onClick={select(c.key)}
              aria-current={active === c.key ? "true" : undefined}
            >
              {c.label}
            </a>
          </li>
        ))}
      </ul>
      <div className="grid grid--anim" key={active} style={{ marginBottom: "var(--section-gap)" }}>
        {shown.map((p) => (
          <ProductCard key={p.slug} product={p} saved={savedSet.has(p.slug)} />
        ))}
      </div>
    </>
  );
}

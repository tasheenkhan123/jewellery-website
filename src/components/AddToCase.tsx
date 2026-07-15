"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import type { Product } from "@/data/catalog";
import { formatPrice } from "./ProductCard";

export function AddToCase({ product }: { product: Product }) {
  const { add, openCase } = useCart();
  const inStock = product.variants.filter((v) => v.stock > 0);
  const single = product.variantType === "default";
  const [selected, setSelected] = useState<string | null>(single ? (inStock[0]?.id ?? null) : null);
  const [confirmed, setConfirmed] = useState(false);

  if (product.soldOut || inStock.length === 0) {
    return (
      <div style={{ display: "grid", gap: "0.75rem", width: "100%" }}>
        <p className="sold-flag" style={{ fontSize: "1rem" }}>Sold</p>
        <p style={{ fontSize: "0.9375rem" }}>This piece has found its keeper. The design remains in the archive.</p>
      </div>
    );
  }

  const label = product.variantType === "ring_size" ? "Ring size" : "Chain length";

  const onAdd = () => {
    if (!selected) return;
    add(product.slug, selected);
    setConfirmed(true);
    window.setTimeout(() => {
      setConfirmed(false);
      openCase();
    }, 900);
  };

  return (
    <div style={{ display: "grid", gap: "1.5rem", width: "100%" }}>
      {!single && (
        <div className="variants" role="group" aria-label={label}>
          <span className="label label--quiet">{label}</span>
          <div className="variant-options">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className="variant-btn"
                aria-pressed={selected === v.id}
                disabled={v.stock === 0}
                onClick={() => setSelected(v.id)}
              >
                {v.label}
                {v.stock === 0 && <span className="sr-only"> — sold</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        className={`btn btn--full ${confirmed ? "btn--confirmed" : ""}`}
        onClick={onAdd}
        disabled={!selected}
        aria-live="polite"
      >
        {confirmed ? `Added — ${formatPrice(product.price)}` : selected ? "Add to Bag" : `Select ${label.toLowerCase()}`}
      </button>
    </div>
  );
}

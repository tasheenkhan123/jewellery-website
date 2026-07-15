"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { getProduct } from "@/data/catalog";
import { formatPrice } from "./ProductCard";
import { Star } from "./Star";

export function CaseDrawer() {
  const { items, isOpen, closeCase, setQty, remove, subtotal } = useCart();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const checkout = async () => {
    setCheckingOut(true);
    setCheckoutError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return;
      }
      setCheckoutError(data.error ?? "Checkout is not available right now.");
    } catch {
      setCheckoutError("Checkout is not available right now.");
    }
    setCheckingOut(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const drawer = drawerRef.current;
    drawer?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCase();
      if (e.key === "Tab" && drawer) {
        const focusables = drawer.querySelectorAll<HTMLElement>(
          'button, a, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCase]);

  return (
    <>
      <div className={`case-scrim ${isOpen ? "case-scrim--open" : ""}`} onClick={closeCase} aria-hidden="true" />
      <div
        ref={drawerRef}
        className={`case-drawer ${isOpen ? "case-drawer--open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        aria-hidden={!isOpen}
      >
        <div className="case-head">
          <span className="title" style={{ fontSize: "1.375rem" }}>Your Bag</span>
          <button type="button" className="nav-link" onClick={closeCase} style={{ background: "none", border: 0, cursor: "pointer", color: "inherit" }}>
            Close
          </button>
        </div>

        {items.length === 0 ? (
          <div className="case-empty">
            <Star size={26} />
            <p>Your bag is empty.</p>
            <Link href="/collection" className="btn btn--ghost" onClick={closeCase}>
              Shop the collection
            </Link>
          </div>
        ) : (
          <>
            <ul className="case-lines">
              {items.map((item) => {
                const product = getProduct(item.slug);
                if (!product) return null;
                const variant = product.variants.find((v) => v.id === item.variantId);
                return (
                  <li key={`${item.slug}-${item.variantId}`} className="case-line">
                    <figure className="beam beam--soft">
                      <Image src={product.image} alt={product.name} width={72} height={90} />
                    </figure>
                    <div>
                      <span className="label">No. {product.caseNo}</span>
                      <p className="case-line-name" style={{ color: "var(--bone)", marginTop: "0.375rem" }}>{product.name}</p>
                      {variant && variant.label !== "One size" && (
                        <p style={{ fontSize: "0.8125rem", marginTop: "0.25rem" }}>{variant.label}</p>
                      )}
                      <div className="qty" style={{ marginTop: "0.75rem" }}>
                        <button type="button" onClick={() => setQty(item.slug, item.variantId, item.qty - 1)} aria-label={`Reduce quantity of ${product.name}`}>−</button>
                        <span style={{ minWidth: "2rem", textAlign: "center" }} aria-live="polite">{item.qty}</span>
                        <button type="button" onClick={() => setQty(item.slug, item.variantId, item.qty + 1)} aria-label={`Increase quantity of ${product.name}`}>+</button>
                      </div>
                    </div>
                    <div style={{ display: "grid", justifyItems: "end", gap: "0.75rem" }}>
                      <span className="price" style={{ fontSize: "1.125rem" }}>{formatPrice(product.price * item.qty)}</span>
                      <button
                        type="button"
                        onClick={() => remove(item.slug, item.variantId)}
                        style={{ background: "none", border: 0, cursor: "pointer", color: "var(--bone-muted)", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", padding: "0.5rem 0" }}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="case-foot">
              <div className="case-total">
                <span className="label label--quiet">Subtotal</span>
                <span className="price">{formatPrice(subtotal)}</span>
              </div>
              <p style={{ fontSize: "0.8125rem" }}>Shipping settled at checkout. Every piece leaves the atelier in its own case — thirty days to be certain.</p>
              {checkoutError && (
                <p role="alert" style={{ fontSize: "0.8125rem", color: "var(--ink)" }}>{checkoutError}</p>
              )}
              <button type="button" className="btn btn--full" onClick={checkout} disabled={checkingOut}>
                {checkingOut ? "One moment…" : "Proceed to checkout"}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

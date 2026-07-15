"use client";

import { useState } from "react";

export type VariantRow = {
  id?: string;
  label: string;
  value: string;
  stockQty: number;
};

/**
 * Client-side add/remove rows for a product's variants, serialized into a
 * single hidden "variantsJson" field so the surrounding <form action={...}>
 * (a Server Action) can parse it with no separate API round-trip.
 */
export function VariantEditor({ initialVariants }: { initialVariants: VariantRow[] }) {
  const [rows, setRows] = useState<VariantRow[]>(
    initialVariants.length > 0 ? initialVariants : [{ label: "", value: "", stockQty: 0 }]
  );

  function update(index: number, patch: Partial<VariantRow>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function remove(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function add() {
    setRows((prev) => [...prev, { label: "", value: "", stockQty: 0 }]);
  }

  return (
    <div className="admin-fieldset">
      <legend>Variants &amp; stock</legend>
      <input type="hidden" name="variantsJson" value={JSON.stringify(rows)} />
      {rows.map((row, i) => (
        <div className="admin-variant-row" key={i}>
          <div className="admin-field">
            <label htmlFor={`variant-label-${i}`}>Label</label>
            <input
              id={`variant-label-${i}`}
              type="text"
              placeholder="US 7"
              value={row.label}
              onChange={(e) => update(i, { label: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={`variant-value-${i}`}>Value</label>
            <input
              id={`variant-value-${i}`}
              type="text"
              placeholder="7"
              value={row.value}
              onChange={(e) => update(i, { value: e.target.value })}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={`variant-stock-${i}`}>Stock</label>
            <input
              id={`variant-stock-${i}`}
              type="number"
              min={0}
              value={row.stockQty}
              onChange={(e) => update(i, { stockQty: Number(e.target.value) || 0 })}
            />
          </div>
          <button type="button" className="link-quiet" onClick={() => remove(i)}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--ghost" onClick={add} style={{ justifySelf: "start" }}>
        Add variant
      </button>
    </div>
  );
}

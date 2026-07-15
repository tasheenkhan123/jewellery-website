import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/admin-guard";
import { getAdminProduct, listPhotoOptions } from "@/lib/admin-products";
import { updateProductAction, deleteProductAction } from "../actions";
import { VariantEditor } from "../VariantEditor";
import { PhotoPicker } from "../PhotoPicker";
import { DeleteButton } from "../DeleteButton";

export const metadata = { title: "Edit Product — VESPER Admin" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const { saved } = await searchParams;
  const [product, photos] = await Promise.all([getAdminProduct(id), listPhotoOptions()]);
  if (!product) notFound();

  const updateWithId = updateProductAction.bind(null, id);
  const deleteWithId = deleteProductAction.bind(null, id);

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "2rem" }}>
        Edit — {product.name}
      </h1>

      {saved && (
        <p className="admin-msg admin-msg--ok" style={{ marginBottom: "1.5rem" }}>
          Saved.
        </p>
      )}

      <form action={updateWithId} className="admin-form admin-form--wide">
        <div className="admin-grid admin-grid--2">
          <div className="admin-field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" type="text" defaultValue={product.name} required />
          </div>
          <div className="admin-field">
            <label htmlFor="slug">Slug</label>
            <input id="slug" name="slug" type="text" pattern="[a-z0-9-]+" defaultValue={product.slug} required />
          </div>
          <div className="admin-field">
            <label htmlFor="caseNo">Case number</label>
            <input id="caseNo" name="caseNo" type="text" defaultValue={product.caseNo} required />
          </div>
          <div className="admin-field">
            <label htmlFor="basePrice">Price (EUR)</label>
            <input
              id="basePrice"
              name="basePrice"
              type="number"
              min="0"
              step="1"
              defaultValue={product.basePrice / 100}
              required
            />
          </div>
          <div className="admin-field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" required defaultValue={product.category}>
              <option value="rings">Rings</option>
              <option value="necklaces">Necklaces</option>
              <option value="earrings">Earrings</option>
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="variantType">Variant type</label>
            <select id="variantType" name="variantType" required defaultValue={product.variantType}>
              <option value="ring_size">Ring size</option>
              <option value="chain_length">Chain length</option>
              <option value="default">Default (one size)</option>
            </select>
          </div>
        </div>

        <div className="admin-field">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" defaultValue={product.description} required />
        </div>

        <PhotoPicker photos={photos} selected={product.image} />

        <div className="admin-grid admin-grid--2">
          <div className="admin-field">
            <label htmlFor="status">Publish status</label>
            <select id="status" name="status" defaultValue={product.status}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
          <label className="admin-checkbox" style={{ alignSelf: "end", marginBottom: "0.7rem" }}>
            <input type="checkbox" name="soldOut" defaultChecked={product.soldOut} />
            Mark as sold
          </label>
        </div>

        <VariantEditor
          initialVariants={product.variants.map((v) => ({
            id: v.id,
            label: v.label,
            value: v.value,
            stockQty: v.stockQty,
          }))}
        />

        <div className="admin-actions">
          <button type="submit" className="btn">
            Save changes
          </button>
          <DeleteButton
            action={deleteWithId}
            confirmText={`Delete "${product.name}"? This cannot be undone.`}
          />
        </div>
      </form>
    </>
  );
}

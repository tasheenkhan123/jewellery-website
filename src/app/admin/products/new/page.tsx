import { requireAdminSession } from "@/lib/admin-guard";
import { listPhotoOptions } from "@/lib/admin-products";
import { createProductAction } from "../actions";
import { VariantEditor } from "../VariantEditor";
import { PhotoPicker } from "../PhotoPicker";

export const metadata = { title: "New Product — VESPER Admin" };

export default async function NewProductPage() {
  await requireAdminSession();
  const photos = await listPhotoOptions();

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "2rem" }}>
        New product
      </h1>
      <form action={createProductAction} className="admin-form admin-form--wide">
        <div className="admin-grid admin-grid--2">
          <div className="admin-field">
            <label htmlFor="name">Name</label>
            <input id="name" name="name" type="text" required />
          </div>
          <div className="admin-field">
            <label htmlFor="slug">Slug</label>
            <input id="slug" name="slug" type="text" pattern="[a-z0-9-]+" required placeholder="meridian" />
          </div>
          <div className="admin-field">
            <label htmlFor="caseNo">Case number</label>
            <input id="caseNo" name="caseNo" type="text" required placeholder="11" />
          </div>
          <div className="admin-field">
            <label htmlFor="basePrice">Price (EUR)</label>
            <input id="basePrice" name="basePrice" type="number" min="0" step="1" required />
          </div>
          <div className="admin-field">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" required defaultValue="rings">
              <option value="rings">Rings</option>
              <option value="necklaces">Necklaces</option>
              <option value="earrings">Earrings</option>
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="variantType">Variant type</label>
            <select id="variantType" name="variantType" required defaultValue="ring_size">
              <option value="ring_size">Ring size</option>
              <option value="chain_length">Chain length</option>
              <option value="default">Default (one size)</option>
            </select>
          </div>
        </div>

        <div className="admin-field">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" required />
        </div>

        <PhotoPicker photos={photos} />

        <div className="admin-grid admin-grid--2">
          <div className="admin-field">
            <label htmlFor="status">Publish status</label>
            <select id="status" name="status" defaultValue="draft">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
          <label className="admin-checkbox" style={{ alignSelf: "end", marginBottom: "0.7rem" }}>
            <input type="checkbox" name="soldOut" />
            Mark as sold
          </label>
        </div>

        <VariantEditor initialVariants={[]} />

        <div className="admin-actions">
          <button type="submit" className="btn">
            Create product
          </button>
        </div>
      </form>
    </>
  );
}

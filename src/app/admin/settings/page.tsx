import { requireAdminSession } from "@/lib/admin-guard";
import { getSettings } from "@/lib/settings";
import { saveSettingsAction } from "./actions";

export const metadata = { title: "Settings — VESPER Admin" };

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdminSession();
  const { saved } = await searchParams;
  const settings = await getSettings();

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "2rem" }}>
        Settings
      </h1>

      {saved && (
        <p className="admin-msg admin-msg--ok" style={{ marginBottom: "1.5rem" }}>
          Saved.
        </p>
      )}

      <form action={saveSettingsAction} className="admin-form">
        <div className="admin-field">
          <label htmlFor="shippingAmount">Flat shipping amount (EUR)</label>
          <input
            id="shippingAmount"
            name="shippingAmount"
            type="number"
            min="0"
            step="0.01"
            defaultValue={settings.shippingAmount / 100}
          />
        </div>
        <p style={{ fontSize: "0.8125rem", color: "var(--ink-muted)" }}>
          Applied uniformly to every order at checkout (BRD D6/FR-4.4). Set to 0 for free shipping.
        </p>
        <div className="admin-actions">
          <button type="submit" className="btn">
            Save
          </button>
        </div>
      </form>
    </>
  );
}

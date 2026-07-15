import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdminSession } from "@/lib/admin-guard";
import { getContentPage, CONTENT_SLUGS } from "@/lib/content";
import { saveContentAction } from "../actions";

export const metadata = { title: "Edit Content — VESPER Admin" };

const TITLES: Record<string, string> = {
  "atelier-story": "Atelier story",
  materials: "Materials",
  "shipping-returns": "Shipping & returns",
};

export default async function EditContentPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdminSession();
  const { slug } = await params;
  if (!CONTENT_SLUGS.includes(slug as (typeof CONTENT_SLUGS)[number])) notFound();

  const page = await getContentPage(slug);
  const saveWithSlug = saveContentAction.bind(null, slug);

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>
        {TITLES[slug] ?? slug}
      </h1>
      <p style={{ color: "var(--ink-muted)", marginBottom: "2rem" }}>
        Rendered publicly at{" "}
        <Link href={`/content/${slug}`} style={{ color: "var(--gold)" }}>
          /content/{slug}
        </Link>
        . Separate paragraphs with a blank line.
      </p>
      <form action={saveWithSlug} className="admin-form admin-form--wide">
        <div className="admin-field">
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" defaultValue={page?.title ?? TITLES[slug] ?? ""} required />
        </div>
        <div className="admin-field">
          <label htmlFor="body">Body</label>
          <textarea id="body" name="body" defaultValue={page?.body ?? ""} required style={{ minHeight: "16rem" }} />
        </div>
        <div className="admin-actions">
          <button type="submit" className="btn">
            Save
          </button>
        </div>
      </form>
    </>
  );
}

import Link from "next/link";
import { requireAdminSession } from "@/lib/admin-guard";
import { CONTENT_SLUGS } from "@/lib/content";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Content — VESPER Admin" };

export default async function AdminContentPage() {
  await requireAdminSession();
  const pages = await prisma.contentPage.findMany();
  const bySlug = new Map(pages.map((p) => [p.slug, p]));

  return (
    <>
      <h1 className="title" style={{ fontSize: "1.75rem", marginBottom: "2rem" }}>
        Content pages
      </h1>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Page</th>
              <th>Title</th>
              <th>Last updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {CONTENT_SLUGS.map((slug) => {
              const page = bySlug.get(slug);
              return (
                <tr key={slug}>
                  <td>{slug}</td>
                  <td>{page?.title ?? <span style={{ color: "var(--ink-muted)" }}>Not written yet</span>}</td>
                  <td>{page?.updatedAt ? page.updatedAt.toLocaleString("en-IE") : "—"}</td>
                  <td>
                    <Link href={`/admin/content/${slug}`}>Edit</Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

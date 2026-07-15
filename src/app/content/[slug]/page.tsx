import { notFound } from "next/navigation";
import { getContentPage, CONTENT_SLUGS } from "@/lib/content";

export async function generateStaticParams() {
  return CONTENT_SLUGS.map((slug) => ({ slug }));
}

export default async function ContentPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getContentPage(slug);
  if (!page) notFound();

  return (
    <main className="container" style={{ paddingTop: "9rem", paddingBottom: "var(--section-gap)" }}>
      <div style={{ maxWidth: "62ch" }}>
        <h1 className="title">{page.title}</h1>
        {page.body.split("\n\n").map((paragraph, i) => (
          <p key={i} style={{ marginTop: i === 0 ? "1.5rem" : "1rem" }}>
            {paragraph}
          </p>
        ))}
      </div>
    </main>
  );
}

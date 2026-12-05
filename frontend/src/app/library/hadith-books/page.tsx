import Link from "next/link";
import assets from "@/content/corpus-assets.json";
import coverage from "@/content/corpus-coverage.json";
import { PageHeading } from "@/components/research-ui";
import { ar, collections } from "@/lib/research";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata(
  "كتب الحديث",
  "فهرس النسخ العربية المحفوظة من كتب الحديث، مع تصفّح الروايات بحسب ترتيب كل نسخة.",
  "/library/hadith-books",
);

export default function HadithBooksPage() {
  const books = Object.entries(assets.collections);

  return (
    <>
      <div className="breadcrumb"><Link href="/library">مكتبة المصادر</Link><span>/</span><span>كتب الحديث</span></div>
      <PageHeading
        eyebrow="مكتبة المصادر"
        title="كتب الحديث"
        description="افتح أي كتاب لقراءة النص العربي المحفوظ، وتصفّح أقسامه أو انتقل إلى رواية برقمها في النسخة."
      />
      <p className="related-actions"><Link className="text-link" href="/corpus">البحث في الأحاديث وإحصاءات المراجعة ←</Link></p>
      <p className="result-count">{ar(books.length)} مجموعة حديثية</p>
      <div className="corpus-collection-grid">
        {books.map(([slug, book]) => {
          const edition = coverage[slug as keyof typeof coverage];
          return (
            <article className="corpus-collection" key={slug}>
              <h2><Link href={`/library/hadith-books/${slug}`}>{collections[slug]}</Link></h2>
              <p>{ar(book.records)} سجلًا في النسخة المحفوظة</p>
              {edition?.coverage === "partial" && <p>{edition.note}</p>}
              <Link className="text-link" href={`/library/hadith-books/${slug}`}>اقرأ الكتاب ←</Link>
            </article>
          );
        })}
      </div>
    </>
  );
}

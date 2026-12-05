import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import assets from "@/content/corpus-assets.json";
import coverage from "@/content/corpus-coverage.json";
import { PageHeading } from "@/components/research-ui";
import { readCollection } from "@/lib/corpus";
import { hadithHref, hadithNumber } from "@/lib/hadith-query";
import { ar, collections } from "@/lib/research";
import { pageMetadata } from "@/lib/site-metadata";

const pageSize = 20;
type Props = {
  params: Promise<{ collection: string }>;
  searchParams: Promise<{ chapter?: string; number?: string; page?: string }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">) {
  const { collection } = await params;
  if (!Object.hasOwn(assets.collections, collection)) return { title: "الكتاب غير موجود" };
  return pageMetadata(
    collections[collection],
    "تصفّح النص العربي بحسب ترتيب النسخة المحفوظة في مكتبة المصادر.",
    `/library/hadith-books/${collection}`,
  );
}

export default async function HadithBookReader({ params, searchParams }: Props) {
  const [{ collection }, query] = await Promise.all([params, searchParams]);
  if (!Object.hasOwn(assets.collections, collection)) notFound();

  const rows = await readCollection(collection);
  const title = collections[collection];
  const edition = coverage[collection as keyof typeof coverage];
  const path = `/library/hadith-books/${collection}`;
  const chapters = [...new Set(rows.flatMap(row =>
    row.reference?.book === undefined ? [] : [String(row.reference.book)],
  ))].sort((a, b) => Number(a) - Number(b));
  const chapter = chapters.find(value => value === query.chapter) ?? "";
  const number = query.number?.trim() ?? "";
  const normalizedNumber = hadithNumber(number);
  const position = normalizedNumber ? rows.findIndex(row => String(row.hadithnumber) === normalizedNumber) : -1;
  if (position >= 0) redirect(`${path}?page=${Math.floor(position / pageSize) + 1}#hadith-${normalizedNumber}`);

  const selected = chapter ? rows.filter(row => String(row.reference?.book) === chapter) : rows;
  const pages = Math.max(1, Math.ceil(selected.length / pageSize));
  const current = Math.min(pages, Math.max(1, Number(query.page) || 1));
  const visible = selected.slice((current - 1) * pageSize, current * pageSize);
  const pageHref = (page: number) => `${path}?${new URLSearchParams({
    ...(chapter ? { chapter } : {}),
    page: String(page),
  })}#book-text`;

  return (
    <>
      <div className="breadcrumb"><Link href="/library">مكتبة المصادر</Link><span>/</span><Link href="/library/hadith-books">كتب الحديث</Link></div>
      <PageHeading
        eyebrow="قراءة الكتاب"
        title={title}
        description={`${ar(rows.length)} سجلًا بحسب ترتيب النسخة المحفوظة. قد يختلف ترقيم الروايات والأقسام بين النسخ.`}
      />
      {edition && <p className="corpus-stat-note">{edition.note}</p>}
      <form action={path} className="filter-bar corpus-filter">
        {chapters.length > 1 && (
          <label>
            القسم في النسخة
            <select name="chapter" defaultValue={chapter}>
              <option value="">جميع الأقسام</option>
              {chapters.map(value => <option key={value} value={value}>القسم {ar(Number(value))}</option>)}
            </select>
          </label>
        )}
        <label>
          انتقل إلى رقم رواية
          <input name="number" defaultValue={number} inputMode="decimal" maxLength={16} dir="ltr" />
        </label>
        <button type="submit" className="button button-dark">عرض النص</button>
      </form>
      {number && <p className="empty-state">لم نجد هذا الرقم في النسخة المحفوظة.</p>}
      <section id="book-text" aria-label={`نص ${title}`}>
        <p className="result-count">{ar(selected.length)} سجلًا · صفحة {ar(current)} من {ar(pages)}</p>
        <div className="hadith-list">
          {visible.map(row => (
            <article className="hadith-record" id={`hadith-${row.hadithnumber}`} key={row.hadithnumber}>
              <div className="record-header">
                <h2>الرواية <bdi>{row.hadithnumber}</bdi></h2>
                {row.reference?.book !== undefined && <span>القسم {ar(row.reference.book)}</span>}
              </div>
              {row.text?.trim() ? (
                <>
                  <p className="font-hadith">{row.text}</p>
                  <Link className="text-link" href={hadithHref(collection, row.hadithnumber)} prefetch={false}>مرجع الرواية ورابطها ←</Link>
                </>
              ) : <p className="muted">لا يتوفّر نص لهذا السجل في النسخة المحفوظة.</p>}
            </article>
          ))}
        </div>
        {pages > 1 && (
          <nav className="pagination" aria-label="صفحات الكتاب">
            {current > 1 && <Link href={pageHref(current - 1)}>السابق</Link>}
            <span>{ar(current)} / {ar(pages)}</span>
            {current < pages && <Link href={pageHref(current + 1)}>التالي</Link>}
          </nav>
        )}
      </section>
    </>
  );
}

import { NarratorFindingLinks } from "@/components/narrator-finding-links";
import libraryEvidence from "@/content/narrator-library-evidence.json";
import { proofHref } from "@/lib/evidence-links";
import { getMediaCatalogue } from "@/lib/media-catalogue";
import { ProofLink } from "@/components/proof-link";
import { NarratorQuoteCard } from "@/components/narrator-quote-card";
import Link from "next/link";
import { notFound } from "next/navigation";
import { narrators,referenceBooks,groupedFindings,narratorEvidenceHref,affiliationCategories } from "@/lib/rijal";
import { casesForNarrator } from "@/lib/case-studies";
import { narratorScans } from "@/lib/narrator-scans";
import { referenceFile, referenceFileHref } from "@/lib/reference-assets";
import { cases } from "@/lib/research";
import { PageHeading } from "@/components/research-ui";
export const dynamic="force-dynamic";
const pageExcerpts: Record<string, string> = {
 "8609/part-01/252": "/evidence/narrators/taqrib-p245.pdf",
 "8609/part-01/433": "/evidence/narrators/taqrib-p426.pdf",
};

function quotePdfHref(bookId: number, fileId: string, page: number) {
 return pageExcerpts[`${bookId}/${fileId}/${page}`]
  ?? `${referenceFileHref(bookId,fileId)}#page=${page}&view=FitH`;
}

function findingPages(person: (typeof narrators)[number], evidence: (typeof narrators)[number]["evidence"][number], index: number, title: string) {
 const finding = evidence.findings[index];
 const scans = narratorScans(person.slug, `${evidence.book_id}-${evidence.page_id}`, index, finding);
 if (scans.length) return scans.map(scan => ({
   pdf: quotePdfHref(scan.book_id, scan.file_id, scan.pdf_page),
   locator: scan.printed_locator,
   highlightScope: scan.entry_highlight ? "entry" as const : undefined,
   scan: {
     src: scan.image, width: scan.width, height: scan.height, rectangles: scan.rectangles,
     alt: `${title}، ${scan.printed_locator}، موضع قول ${finding.critic}`,
   },
 }));
 const printed = evidence.printedPage;
 const file = printed && referenceFile(String(evidence.book_id), printed.file);
 return printed && file && printed.page >= 1 && printed.page <= file.pages
   ? [{ pdf: quotePdfHref(evidence.book_id, printed.file, printed.page), locator: evidence.locator }] : [];
}

type Params={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Params){const {slug}=await params;return {title:narrators.find(n=>n.slug===slug)?.name||"الترجمة غير موجودة"};}
export default async function NarratorPage({params,searchParams}:Params & {searchParams:Promise<{witness?:string}>}){
 const {slug}=await params;const person=narrators.find(n=>n.slug===slug);if(!person)notFound();
 const {witness}=await searchParams;
 const selectedDocument=person.caseDocuments?.find(document=>document.id===witness);
 const attachments=(libraryEvidence as Record<string,{id:number;note:string;visual_checked:boolean}[]>)[slug]||[];
 const catalogue=attachments.length?await getMediaCatalogue():{};
 const documents=await Promise.all(attachments.map(async item=>({...item,href:await proofHref(item.id),title:catalogue[String(item.id)]?.title||"وثيقة من المكتبة"})));
 const linkedDocuments=documents.filter((item,index,all)=>item.href&&all.findIndex(other=>other.href===item.href)===index);
 const mentionedIn=casesForNarrator(slug);
 const critical=person.evidence.flatMap(e=>e.findings.flatMap((finding,index)=>
  finding.critical||(mentionedIn.length&&affiliationCategories.has(finding.category))?[{e,finding,index}]:[]));
 const hasCriticalSection = critical.length > 0 || Boolean(person.caseDocuments?.length);
 const contextLinks=person.caseLinks?.length?<ul className="case-citations">{person.caseLinks.map(source=><li key={source.href}><Link className="text-link" href={source.href}>{source.label} ←</Link></li>)}</ul>:null;
 return <><div className="breadcrumb"><Link href="/narrators">الرواة وأقوال النقاد</Link><span>/</span><span>{person.name}</span></div>
 <PageHeading eyebrow="ترجمة موثقة بالنقول" title={person.name} description="أقوال منسوبة إلى نقادها، مع نصها وموضعها وسياقها. النقول المعروضة لا تمثل استقصاءً لجميع المصادر أو حكماً مستقلاً من الموسوعة." />
 {hasCriticalSection&&<section id="critical-findings" className="article-section narrator-scrutiny" aria-labelledby="critical-title">
 <h2 id="critical-title">{critical.length ? "الأقوال التي نُبّه إليها في الإسناد" : "أقوال النقاد وشواهدها"}</h2>
 {person.caseDocuments?.map(document=>(
   <NarratorQuoteCard key={document.id} id={document.id} critic={document.critic} title={document.title}
     locator={document.locator} quote={document.quote} note={document.note} previewOpen={selectedDocument ? selectedDocument.id===document.id : document.previewOpen} pages={[{
       pdf: document.pdf, locator: document.locator,
       scan: {
         src: document.image, width: document.width, height: document.height, rectangles: document.rectangles,
         alt: `${document.title}، ${document.locator}، موضع قول ${document.critic}`,
       },
     }]} />
 ))}
 {critical.map(({e,finding,index})=>{
   const title=referenceBooks.find(book=>book.id===e.book_id)!.title;
   const evidenceHref=narratorEvidenceHref(person,e,index);
   return (
     <NarratorQuoteCard key={evidenceHref} critic={finding.critic} title={title} locator={e.locator}
       quote={finding.quote} pages={findingPages(person,e,index,title)}
       previewOpen={!person.caseDocuments?.length&&critical[0]?.e===e&&critical[0]?.index===index}>
       <p><Link className="text-link" href={evidenceHref}>اقرأ سياق الاقتباس في {title} ←</Link></p>
     </NarratorQuoteCard>
   );
 })}
 {person.caseNotes?.map(note=><p key={note}>{note.split(/(«[^»]+»)/u).map((part,index)=>index%2===1?<mark key={index}>{part}</mark>:part)}</p>)}
 {contextLinks}
 </section>}
 {!hasCriticalSection&&person.caseNotes?.length ? <section className="article-section">
 <h2>سياق الرواية</h2>
 {person.caseNotes.map(note=><p key={note}>{note}</p>)}
 {contextLinks}
 </section> : null}
 {mentionedIn.length>0&&<section className="article-section">
 <h2>الأسانيد التي ورد فيها الراوي</h2>
 <ul className="case-citations">{mentionedIn.map(caseSlug=><li key={caseSlug}><Link className="text-link" href={`/cases/${caseSlug}#texts`}>{cases.find(item=>item.slug===caseSlug)?.title ?? caseSlug} ←</Link></li>)}</ul>
 </section>}
 <section className="article-section"><h2>الأوصاف المفهرسة</h2><p><strong>في التشيع:</strong> <NarratorFindingLinks person={person} affiliation={true}/></p><p><strong>في النقد والتوثيق:</strong> <NarratorFindingLinks person={person} affiliation={false}/></p><p className="small muted">يبقى كل لفظ منسوباً إلى قائله؛ لا يجمع الفهرس الأقوال في درجة رقمية. هوية الراوي في أي إسناد تحتاج مقابلة مستقلة قبل تطبيق الحكم على الطريق.</p></section>
 {person.evidence.map(e=>{const book=referenceBooks.find(b=>b.id===e.book_id)!;return <section className="article-section" key={`${e.book_id}-${e.page_id}`} data-narrator-source={`${e.book_id}/${e.page_id}`}>
 <h2>{book.title} — {e.locator}</h2><dl className="metadata-list"><div><dt>المؤلف</dt><dd>{book.author}</dd></div><div><dt>الطبعة المنقول عنها</dt><dd>{book.edition}</dd></div><div><dt>رقم الترجمة</dt><dd>{e.entry_number}</dd></div></dl>
 {groupedFindings(e).map(f=>{
   const index=e.findings.findIndex(item=>item.quote===f.quote&&item.critic===f.critic);
   const href=narratorEvidenceHref(person,e,index);
   const featured=critical.some(item=>item.e===e&&item.index===index);
   return <NarratorQuoteCard key={href} critic={f.critic} title={book.title} locator={e.locator}
     quote={f.quote} pages={featured?[]:findingPages(person,e,index,book.title)}
     previewOpen={!hasCriticalSection&&e===person.evidence[0]&&index===0}>
     <p><Link className="text-link" href={href}>اقرأ سياق الاقتباس وموضعه ←</Link></p>
     <p className="small muted">الألفاظ المفهرسة: {[...new Set(f.labels)].join(" · ")}</p>
   </NarratorQuoteCard>;
 })}
 <p><Link className="text-link" href={`/library/references/${book.id}`}>بطاقة الكتاب وطرق القراءة ←</Link> {!person.caseNotes&&<a className="button button-dark" href={e.url} target="_blank" rel="noopener noreferrer">افتح النص في موضعه بالشاملة ↗</a>}</p>
 {!person.caseNotes&&e.continuation_pages?.map(page=><p key={page.page_id}><a className="text-link" href={page.url} target="_blank" rel="noopener noreferrer">تابع الترجمة في صفحة المصدر التالية ({page.page_id}) ↗</a></p>)}
 <details><summary>سياق الترجمة في الصفحة</summary><p className="source-context">{e.context}</p></details>
 </section>;})}
 {linkedDocuments.length>0&&<section className="article-section" data-narrator-library-evidence={linkedDocuments.length}><h2>الوثائق والصور المرتبطة في مكتبتنا</h2><p>جُمعت الوثائق بحسب الراوي، مع إبقاء تعليقات المصدر في صفحاتها. ربط الوثيقة هنا لا يعني اعتماد كل ما ورد فيها أو مقابلة جميع صورها؛ تظهر ملاحظة المقابلة لكل ملف.</p>{linkedDocuments.map(item=><ProofLink key={item.id} href={item.href!} title={item.title} description={item.note} />)}</section>}
 <Link className="text-link" href="/narrators">العودة إلى جدول الرواة ←</Link></>;
}

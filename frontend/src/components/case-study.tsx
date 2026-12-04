import Link from "next/link";
import Image from "next/image";
import { evidenceAnchor, type Passage, type Study } from "@/lib/case-studies";
import { getArchive } from "@/lib/archive";
import { proofHref } from "@/lib/evidence-links";
import { hadithHref } from "@/lib/hadith-query";
import { ProofLink } from "./proof-link";
import { CaseEvidencePreview } from "./case-evidence-preview";

function ReviewSources({ sources }: { sources: { label: string; url: string }[] }) {
  return <ul className="case-citations">{sources.map(source => (
    <li key={source.label}><a className="text-link" href={source.url}>{source.label} ←</a></li>
  ))}</ul>;
}

export function PassageChain({ passage }: { passage: Passage }) {
  const review = passage.chainReview;
  if (!review) return passage.chain;

  return <>
    <p>تفتح أسماء الرواة تراجمهم وأقوال النقاد في تبويب جديد. تظهر ملاحظات النقاد بجانب الأسماء المعنية.</p>
    <ol className="case-chain" aria-label="رواة الإسناد حسب ترتيبهم في المصدر">
      {review.narrators.map((narrator, index) => (
        <li key={`${narrator.slug ?? narrator.label}-${index}`} className={narrator.scrutiny ? "case-chain-scrutiny" : undefined}>
          {narrator.prefix && <span className="muted">{narrator.prefix} </span>}
          {narrator.slug ? <Link className="text-link" href={`/narrators/${narrator.slug}${narrator.scrutiny ? "#critical-findings" : ""}`}
            target="_blank" rel="noopener" prefetch={false}>
            {narrator.name ?? narrator.label}
            {narrator.scrutiny && <span className="case-chain-note">{narrator.scrutiny}</span>}
          </Link> : <span>{narrator.label}</span>}
        </li>
      ))}
    </ol>
  </>;
}

export function PassageChainReview({ passage }: { passage: Passage }) {
  const review = passage.chainReview;
  if (!review?.summary) return null;

  return <div className="case-chain-review">
    <p><strong>خلاصة فحص الإسناد</strong></p>
    <p>{review.summary}</p>
    {review.sources?.length ? <ReviewSources sources={review.sources} /> : null}
  </div>;
}

export function CasePassages({ study }: { study: Study }) {
  return study.passages?.map((passage) => (
    <article className="case-passage" key={passage.source}>
      <h3>{passage.source}</h3>
      <p className="case-passage-status">{passage.status}</p>
      <dl>
        <div><dt>الإسناد</dt><dd><PassageChain passage={passage} /></dd></div>
        <div><dt>المتن أو موضع الشاهد</dt><dd>{passage.text}</dd></div>
      </dl>
      <PassageChainReview passage={passage} />
      {passage.corpus && <Link className="text-link" href={hadithHref(passage.corpus.collection, passage.corpus.number)}>النص الكامل في قاعدة الأحاديث ←</Link>}
      {passage.citation && <a className="text-link" href={passage.citation.url}
        target={passage.citation.url.startsWith("#") ? undefined : "_blank"}
        rel={passage.citation.url.startsWith("#") ? undefined : "noopener noreferrer"}>
        {passage.citation.label} ←
      </a>}
    </article>
  ));
}

export async function CaseStudyEvidence({ study }: { study: Study }) {
  const ids = [...new Set(study.sections.flatMap(section => section.evidence?.map(item => item.id) ?? []))];
  const [archive, proofLinks] = await Promise.all([
    getArchive(),
    Promise.all(ids.map(async id => [id, await proofHref(id)] as const)),
  ]);
  const links = new Map(proofLinks);
  const media = new Map(archive.map(item => [item.id, item]));
  return (
    <section id="archive-matches" className="article-section case-arguments">
      <h2>شرح الحجة وأدلتها</h2>
      {study.sections.map(section => (
        <section className="case-argument" key={section.title}>
          <h3>{section.title}</h3>
          {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          {section.facsimile && (
            <figure className="case-evidence" id={section.facsimile.id}>
              <figcaption>
                <h4>{section.facsimile.title}</h4>
                <p>{section.facsimile.attribution}</p>
              </figcaption>
              <blockquote>{section.facsimile.excerpt}</blockquote>
              <div className="case-preview-panel case-highlight-page">
                <Image
                  src={section.facsimile.image}
                  alt={`صورة ${section.facsimile.title}`}
                  width={section.facsimile.width}
                  height={section.facsimile.height}
                  unoptimized
                />
                {section.facsimile.highlights?.map(({ left, top, width, height }) => (
                  <span
                    key={`${left}-${top}`}
                    className="case-highlight"
                    aria-hidden="true"
                    style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                  />
                ))}
              </div>
              <ProofLink href={section.facsimile.pdf} title="الصفحة المصوّرة بصيغة PDF" action="فتح ملف PDF" newTab />
            </figure>
          )}
          {section.evidence?.map(evidence => {
            const href = links.get(evidence.id);
            const target = href?.startsWith("/sources/") ? `${href}#media-source-${evidence.id}` : href;
            const kind = media.get(evidence.id)?.kind;
            const page = evidence.page ?? 1;
            const original = `/api/media/${evidence.id}${kind === "pdf" ? `#page=${page}` : ""}`;
            const anchor = evidenceAnchor(study, evidence);
            return (
              <div key={anchor} id={anchor} className="case-evidence">
                <h4>{evidence.title}</h4>
                <p>{evidence.explanation}</p>
                {target && (kind === "pdf" || kind === "image") ? (
                  <CaseEvidencePreview title={evidence.title} original={original} highlights={evidence.highlights}
                    pdfPageImage={kind === "pdf" ? `/evidence/cases/${evidence.id}-${page}.webp` : undefined}>
                    <ProofLink href={target} title="بيانات المرجع وصفحاته" action="عرض المرجع" newTab />
                  </CaseEvidencePreview>
                ) : target && <ProofLink href={target} title="بيانات المرجع وصفحاته" action="عرض المرجع" newTab />}
              </div>
            );
          })}
          {section.citations?.length && <ul className="case-citations">{section.citations.map(citation => (
            <li key={citation.url}><a className="text-link" href={citation.url}>{citation.label} ←</a></li>
          ))}</ul>}
        </section>
      ))}
    </section>
  );
}

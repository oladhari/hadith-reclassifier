export const dynamic = "force-dynamic";
import { BundleLinks } from "@/components/research-bundles";
import Link from "next/link";
import { notFound } from "next/navigation";
import { topics } from "@/lib/topics";
import { cases } from "@/lib/research";
import { caseStudies } from "@/lib/case-studies";
import { TopicStudyEvidence } from "@/components/case-study";
import { PageHeading } from "@/components/research-ui";
import { ArchiveMatches } from "@/components/archive-matches";
import { ThemedLibrary } from "@/components/themed-library";
export function generateStaticParams() {
  return topics.map((topic) => ({ slug: topic.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: topics.find((t) => t.slug === slug)?.title || "محور الموسوعة",
  };
}
export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page = "1" } = await searchParams;
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) notFound();
  const related = topic.cases.flatMap(caseSlug => cases.filter(item => item.slug === caseSlug));
  return (
    <>
      <div className="breadcrumb">
        <Link href="/topics">محاور الموسوعة</Link>
        <span>/</span>
        <span>{topic.title}</span>
      </div>
      <PageHeading
        title={topic.title}
        description={topic.description}
      />
      <nav className="topic-questions" aria-label="أسئلة المحور">
        {related.map(item => <a className="text-link" key={item.slug} href={`#reply-${item.slug}`}>
          {caseStudies[item.slug].topicTitle ?? item.title}
        </a>)}
      </nav>
      <div className="topic-answers">
        {related.map(item => {
          const study = caseStudies[item.slug];
          return (
            <section className="case-argument" id={`reply-${item.slug}`} key={item.slug}>
              <h2>{study.topicTitle ?? item.title}</h2>
              <p><strong>الشبهة</strong> {study.objection}</p>
              <p><strong>الردّ المختصر</strong> {study.finding}</p>
              <Link className="text-link" href={`/cases/${item.slug}`}>اقرأ الردّ المفصّل وأدلته ←</Link>
              <TopicStudyEvidence study={study} caseSlug={item.slug} />
            </section>
          );
        })}
      </div>
      <details className="topic-archive">
        <summary>المصادر ومواد الأرشيف المرتبطة بالمحور</summary>
        <ArchiveMatches
          matches={topic}
          extraIds={related.flatMap((item) => [...item.posts, ...item.evidence])}
          page={Number.parseInt(page) || 1}
          baseURL={`/topics/${slug}`}
        />
        <BundleLinks topic={slug} />
        <ThemedLibrary topic={slug} />
      </details>
    </>
  );
}

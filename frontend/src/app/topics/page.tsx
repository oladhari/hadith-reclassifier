import Link from "next/link";
import { pageMetadata } from "@/lib/site-metadata";
import { BundleLinks } from "@/components/research-bundles";
import { topics } from "@/lib/topics";
import { PageHeading, TopicCard } from "@/components/research-ui";
export const metadata = pageMetadata(
  "محاور الموسوعة",
  "محاور بحثية تجمع الروايات والشواهد والمصادر المصوّرة، مع شرح الأدلة وإحالات إلى أصولها.",
  "/topics",
);
export default function TopicsPage() {
  return (
    <>
      <PageHeading
        eyebrow="محاور الموسوعة"
        title="المحاور الرئيسية في الموسوعة"
        description="اختر محورًا لتجد القضايا المرتبطة به، ثم اقرأ الروايات والأدلة وصفحات الكتب داخل كل ملف."
      />
      <p className="section-intro">
        <Link className="text-link" href="/cases">عرض جميع القضايا والأدلة ←</Link>
      </p>
      <div className="topic-grid">
        {topics.map(topic => <TopicCard topic={topic} key={topic.slug} />)}
      </div>
      <BundleLinks />
    </>
  );
}

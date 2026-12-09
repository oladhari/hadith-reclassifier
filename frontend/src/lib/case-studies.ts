import studies from "@/content/case-studies.json";

type Citation = { label: string; url: string };
// Coordinates are percentages of the source page, measured from the top left.
export type EvidenceHighlight = { left: number; top: number; width: number; height: number };

type Evidence = {
  id: number;
  title: string;
  explanation: string;
  page?: number;
  highlights?: EvidenceHighlight[];
  featured?: boolean;
};
type ChainNarrator = {
  slug?: string;
  label: string;
  name?: string;
  prefix?: string;
  scrutiny?: string;
};
export type Passage = {
  source: string;
  status: string;
  chain: string;
  text: string;
  corpus?: { collection: string; number: number };
  citation?: Citation;
  chainReview?: {
    summary?: string;
    narrators: ChainNarrator[];
    sources?: Citation[];
  };
};
export type Study = {
  topicTitle?: string;
  objection: string;
  finding: string;
  passages?: Passage[];
  sections: {
    id: string;
    title: string;
    answer: string;
    paragraphs: string[];
    evidence?: Evidence[];
    citations?: Citation[];
    facsimile?: {
      id: string;
      title: string;
      attribution: string;
      excerpt: string;
      image: string;
      width: number;
      height: number;
      pdf: string;
      highlights?: EvidenceHighlight[];
    };
  }[];
};

export const caseStudies: Record<string, Study> = studies;

export function featuredEvidence(study: Study): Evidence[] {
  return study.sections.flatMap(section => section.evidence?.filter(item => item.featured) ?? []);
}

export function reviewedCasePassages(collection: string, number: string) {
  const matches = Object.values(caseStudies).flatMap(study => study.passages ?? []).filter(passage =>
    passage.chainReview && passage.corpus?.collection === collection && String(passage.corpus.number) === number,
  );
  return matches.filter((passage, index) => matches.findIndex(other => other.source === passage.source) === index);
}

export function casesForNarrator(narratorSlug: string) {
  return Object.entries(caseStudies).flatMap(([slug, study]) =>
    study.passages?.some(passage => passage.chainReview?.narrators.some(narrator => narrator.slug === narratorSlug))
      ? [slug]
      : [],
  );
}

export function evidenceAnchor(study: Study, evidence: Evidence): string {
  const first = study.sections.flatMap(section => section.evidence ?? [])
    .find(item => item.id === evidence.id);
  const base = `evidence-${evidence.id}`;
  return first === evidence ? base : `${base}-${evidence.page ?? 1}`;
}


import data from "@/content/narrator-directory.json";
import adultNursing from "@/content/adult-nursing-narrators.json";
import caseNarrators from "@/content/case-narrators.json";
import references from "@/content/reference-books.json";
import type { ScanRectangle } from "@/components/highlighted-scan";
export const referenceBooks=references;
type DirectoryNarrator=typeof data.entries[number];
type DirectoryEvidence=DirectoryNarrator["evidence"][number];
export type Finding=DirectoryEvidence["findings"][number] & { critical?: boolean };
export type Narrator=Omit<DirectoryNarrator, "evidence"> & {
 evidence: (Omit<DirectoryEvidence, "findings"> & {
   findings: Finding[];
   printedPage?: { file: string; page: number };
 })[];
 caseNotes?: string[];
 caseLinks?: { label: string; href: string }[];
 caseDocuments?: {
   id: string;
   critic: string;
   title: string;
   locator: string;
   quote: string;
   note: string;
   category?: string;
   pdf: string;
   source: string;
   image: string;
   width: number;
   height: number;
   rectangles: ScanRectangle[];
   previewOpen?: boolean;
 }[];
};
export const narrators:Narrator[]=[...data.entries,...adultNursing.entries,...caseNarrators.entries];
export type Evidence=Narrator["evidence"][number];
export const findingNames:Record<string,string>={mild:"تشيع يسير / خفيف",tashayyu:"وصف بالتشيع دون درجة محددة",shii_jald:"شيعي جلد",rafidi_jald:"رافضي جلد",ghulu:"غلو أو إفراط في التشيع",liar:"اتهام صريح بالكذب بلفظ كذاب",accused:"متهم بالكذب",abandoned:"متروك أو لا يكتب حديثه",weak:"تضعيف أو نكارة",unknown:"مجهول",reliability:"أقوال توثيق أو صدق",counterassessment:"تعقيب مخالف للجرح"};
export const affiliationCategories=new Set(["mild","tashayyu","shii_jald","rafidi_jald","ghulu"]);
export function findings(person:Narrator){return person.evidence.flatMap(e=>e.findings);}
export function quotedLabels(person:Narrator,affiliation:boolean){return [...new Set(findings(person).filter(f=>affiliationCategories.has(f.category)===affiliation).map(f=>f.label))];}
export function groupedFindings(evidence:Evidence){
 const groups=new Map<string,{critic:string;quote:string;labels:string[]}>();
 for(const finding of evidence.findings){const key=JSON.stringify([finding.critic,finding.quote]);const group=groups.get(key)||{critic:finding.critic,quote:finding.quote,labels:[]};group.labels.push(finding.label);groups.set(key,group);}
 return [...groups.values()];
}
export function narratorEvidenceHref(person:Narrator,evidence:Evidence,index=0){
 return `/narrators/${person.slug}/evidence/${evidence.book_id}-${evidence.page_id}?quote=${index}`;
}
export function narratorDocumentHref(person:Narrator,documentId:string){
 return `/narrators/${person.slug}?witness=${documentId}#${documentId}`;
}

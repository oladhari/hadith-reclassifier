import Link from "next/link";
import { affiliationCategories,narratorDocumentHref,narratorEvidenceHref,type Narrator } from "@/lib/rijal";
export function NarratorFindingLinks({person,affiliation}:{person:Narrator;affiliation:boolean}){
 const links=person.evidence.flatMap(e=>e.findings.flatMap((f,index)=>affiliationCategories.has(f.category)===affiliation
  ? [{href:narratorEvidenceHref(person,e,index),label:f.label,critic:f.critic}] : []));
 for(const document of person.caseDocuments??[]){
  if(document.category&&affiliationCategories.has(document.category)===affiliation)
   links.push({href:narratorDocumentHref(person,document.id),label:document.quote,critic:document.critic});
 }
 if(!links.length)return <>{affiliation?"لم يرد في النقول المعروضة":"لا حكم آخر في المقتطف المعروض"}</>;
 return <>{links.map(({href,label,critic},i)=><span key={href}>{i>0&&" · "}<Link className="narrator-evidence-link" href={href} title={`تحقق من قول ${critic} واقرأ النص والصورة`}>{label}</Link></span>)}</>;
}

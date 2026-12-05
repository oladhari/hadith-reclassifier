import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
const directory=JSON.parse(await readFile(new URL('src/content/narrator-directory.json',root),'utf8'));
const adultNursing=JSON.parse(await readFile(new URL('src/content/adult-nursing-narrators.json',root),'utf8'));
const caseNarrators=JSON.parse(await readFile(new URL('src/content/case-narrators.json',root),'utf8'));
const studies=JSON.parse(await readFile(new URL('src/content/case-studies.json',root),'utf8'));
const locations={...JSON.parse(await readFile(new URL('src/content/narrator-scan-locations.json',root),'utf8')),...JSON.parse(await readFile(new URL('src/content/adult-nursing-narrator-scans.json',root),'utf8')),...JSON.parse(await readFile(new URL('src/content/case-narrator-scans.json',root),'utf8'))};
const assets=JSON.parse(await readFile(new URL('src/content/reference-book-assets.json',root),'utf8'));
const base=process.env.RESEARCH_TEST_URL||'http://127.0.0.1:3015';
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
async function request(path){return fetch(base+path,{signal:AbortSignal.timeout(60000)});}
async function html(path){const r=await request(path);assert.equal(r.status,200,path);return r.text();}
let checked=0;const images=new Set();const pdfPages=new Set();
for(const person of [...directory.entries,...adultNursing.entries,...caseNarrators.entries]){
 assert.ok(person.evidence.some(e=>e.findings.length)||person.caseDocuments?.length,person.slug+' has a source scan');
 for(const e of person.evidence){
  for(const [index,f] of e.findings.entries()){
   const key=`${person.slug}/${e.book_id}-${e.page_id}/${index}`;
   const path=`/narrators/${person.slug}/evidence/${e.book_id}-${e.page_id}?quote=${index}`;
   assert.ok(e.context.includes(f.quote),key);
   const page=await html(path);assert.ok(page.includes(`<mark>${escape(f.quote)}</mark>`),key+' exact highlight');assert.ok(page.includes(escape(f.critic)),key+' attributed critic');
   const scans=locations[key];
   assert.ok(scans?.length,key+' mapped scan');
   for(const scan of scans){
    assert.equal(scan.quote_sha256,createHash('sha256').update(f.critic+'\n'+f.quote).digest('hex'));
    const file=assets[e.book_id].files.find(f=>f.id===scan.file_id);assert.equal(file.sha256,scan.sha256);
    assert.ok(scan.pdf_page>=1&&scan.pdf_page<=file.pages);assert.match(scan.image,/^\/evidence\/narrators\/[a-f0-9]{16}-\d+\.webp$/);
    assert.ok(scan.rectangles.length);for(const r of scan.rectangles){assert.ok(r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=100&&r.y+r.height<=100,key+' valid rectangle');}
    if(!person.caseNotes)assert.ok(page.includes(escape(scan.source_url)),key+' specific electronic source');
    assert.ok(page.includes(`src="${scan.image}"`));assert.ok(page.includes(`data-scan-page="${scan.pdf_page}"`));assert.ok(page.includes('أخفِ التظليل لفحص الأصل'));
    if(scan.entry_highlight)assert.ok(page.includes("موضع الترجمة مظلّل"),key);
    const full=`/library/references/${e.book_id}?file=${scan.file_id}&page=${scan.pdf_page}`;assert.ok(page.includes(escape(full)+'#read-book'));
    if(!pdfPages.has(full)){pdfPages.add(full);const reader=await html(full);assert.ok(reader.includes(`/api/reference-books/${e.book_id}/${scan.file_id}#page=${scan.pdf_page}&amp;view=FitH`));}
    if(!images.has(scan.image)){images.add(scan.image);const image=await request(scan.image);assert.equal(image.status,200);const hash=createHash('sha256').update(Buffer.from(await image.arrayBuffer())).digest('hex');assert.equal(hash,scan.image_sha256);}
   }
   checked++;
  }
 }
}
const anchorChecks=new Set();
for(const [slug,study] of Object.entries(studies)){
 if(!study.passages?.length)continue;
 const caseHtml=await html('/cases/'+slug);
 for(const passage of study.passages){
  const reader=passage.corpus?await html(`/corpus/${passage.corpus.collection}/${passage.corpus.number}`):null;
  assert.ok(passage.chainReview?.narrators.length,passage.source);
  for(const narrator of passage.chainReview.narrators){
   if(!narrator.slug)continue;
   const relative=`/narrators/${narrator.slug}`;
   const anchored=relative+(narrator.scrutiny?'#critical-findings':'');
   for(const rendered of [caseHtml,reader].filter(Boolean))assert.ok(rendered.includes(`target="_blank" rel="noopener" href="${anchored}"`),anchored);
   if(narrator.scrutiny&&!anchorChecks.has(relative)){
    assert.ok((await html(relative)).includes('id="critical-findings"'),anchored);
    anchorChecks.add(relative);
   }
  }
 }
}
for(const person of [...adultNursing.entries,...caseNarrators.entries].filter(person=>person.caseDocuments?.length)){
 const profile=await html('/narrators/'+person.slug);
 for(const document of person.caseDocuments){
  assert.ok(profile.includes(`id="${document.id}"`));
  assert.ok(profile.includes(`<mark>${escape(document.quote)}</mark>`));
  assert.ok(profile.includes(`href="${escape(document.pdf)}"`));
  assert.ok(profile.includes(`src="${document.image}"`));
  const selected=await html('/narrators/'+person.slug+'?witness='+document.id);
  const card=selected.split(`id="${document.id}"`)[1]?.split('</article>')[0];
  assert.ok(card?.includes('<details class="quote-context" open=""'),document.id+' selected scan opens');
  for(const r of document.rectangles){
   assert.ok(r.x>=0&&r.y>=0&&r.width>0&&r.height>0&&r.x+r.width<=100&&r.y+r.height<=100,document.id);
  }
  const pdf=await request(document.pdf);
  assert.equal(pdf.status,200,document.title);
  assert.match(pdf.headers.get('content-type')??'',/^application\/pdf/);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  const image=await request(document.image);
  assert.equal(image.status,200,document.title);
 }
}
for(const [slug,sourceId,index,printedPage] of [
 ['amr-al-naqid','8609-352',0,426],
 ['sufyan-ibn-uyayna','8609-171',1,245],
]){
 const person=adultNursing.entries.find(entry=>entry.slug===slug);
 const evidence=person.evidence.find(entry=>`${entry.book_id}-${entry.page_id}`===sourceId);
 const scan=locations[`${slug}/${sourceId}/${index}`][0];
 const profile=await html('/narrators/'+slug);
 const pdfPath=`/evidence/narrators/taqrib-p${printedPage}.pdf`;
 assert.ok(profile.includes(`href="${pdfPath}" target="_blank" rel="noopener"`),slug);
 assert.ok(profile.includes(`<mark>${escape(evidence.findings[index].quote)}</mark>`),slug);
 assert.ok(profile.includes(`<summary>عاين العبارة مظللة في صورة الصفحة</summary>`),slug);
 assert.ok(profile.includes(`src="${scan.image}"`),slug);
 assert.ok(profile.includes(`href="/narrators/${slug}/evidence/${sourceId}?quote=${index}"`),slug);
 const pdf=await request(pdfPath);
 assert.equal(pdf.status,200,pdfPath);
 assert.match(pdf.headers.get('content-type')??'',/^application\/pdf/);
 assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
}
const multiPageProfile=await html('/narrators/ibn-abi-umar-al-adani');
for(const page of [127,128]){
 assert.ok(multiPageProfile.includes(`href="/api/reference-books/2170/part-08#page=${page}&amp;view=FitH"`));
}
const list=await html('/narrators?q='+encodeURIComponent('وكيع'));assert.ok(list.includes('/narrators/waki-ibn-al-jarrah/evidence/1692-2365?quote=1'));
assert.equal(locations['waki-ibn-al-jarrah/1692-2365/1'][0].pdf_page,336);assert.equal(locations['waki-ibn-al-jarrah/1692-2365/1'][0].source_url,'https://shamela.ws/book/1692/2366');
assert.equal(locations['jafar-ibn-ziyad/8609-66/0'][0].pdf_page,147);
for(const path of ['/narrators/no-person/evidence/1692-5','/narrators/waki-ibn-al-jarrah/evidence/1692-5','/narrators/waki-ibn-al-jarrah/evidence/1692-2365?quote=99','/narrators/waki-ibn-al-jarrah/evidence/1692-2365?quote=-1','/narrators/waki-ibn-al-jarrah/evidence/1692-2365?quote=1e0','/library/references/1692?file=part-04&page=751'])assert.equal((await request(path)).status,404,path);
const malicious='/narrators/waki-ibn-al-jarrah/evidence/1692-2365?quote='+encodeURIComponent('<img src=x onerror=alert(1)>');assert.equal((await request(malicious)).status,404);
console.log(JSON.stringify({findings:checked,scan_images:images.size,exact_quotes:'passed',critic_attribution:'passed',source_pdf_checksums:'passed',page_fragments:'passed',image_integrity:'passed',invalid_selections:'passed'}));

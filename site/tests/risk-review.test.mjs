import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderDetail} from '../public/details.js';
import {compare} from '../public/risk-review.js';
const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const html=renderDetail('risk-review',data);
test('Review is linked from the first of eight checklist items and carries the complete original',()=>{
 const list=renderDetail('pension-risk',data);
 assert.match(list,/href="#risk-review"/);
 assert.equal((list.match(/data-risk-row=/g)||[]).length,8);
 for(const markup of [list,html]){
  assert.match(markup,/작성일 <time datetime="2025-12-29">2025\.12\.29<\/time><\/span><span>작업자 <b>황승태/);
  assert.match(markup,/황승태/);
  assert.match(markup,/risk-agenda-20251229.pptx/);
 }
 assert.equal(createHash('sha256').update(readFileSync(new URL('../public/risk-agenda-20251229.pptx',import.meta.url))).digest('hex'),'ce48f7bc0b314c834eaa40045f898946ca798b06d14adeecfeb83aad3151f3a2');
});
test('Same seven firms, author assumptions in eok and separate review evidence',()=>{
 const firms=compare(data);
 assert.equal(firms.length,7);
 assert.equal(firms.reduce((n,f)=>n+f.plan,0),755246);
 assert.equal(firms.reduce((n,f)=>n+f.actual,0),611000);
 assert.match(html,/80.9%/);
 assert.equal(html.match(/<blockquote>/g).length,9);
 assert.equal(html.match(/data-rv-item=/g).length,9);
 assert.doesNotMatch(html,/undefined|NaN/);
 for(const {r} of firms)assert.ok(html.includes(r.rceptNo));
});

import {slides} from '../public/risk-agenda-data.js';
test('Full agenda opens as a native report with every body paragraph and presenter note',()=>{
 const list=renderDetail('pension-risk',data);
 const report=renderDetail('risk-agenda',data);
 assert.match(list.split('</article>')[0],/data-check="risk-agenda".*href="#risk-agenda"/);
 assert.match(html,/href="#risk-agenda"/);
 assert.equal(report.match(/data-rr-panel=/g).length,10);
 assert.equal(report.match(/data-rr-step=/g).length,10);
 assert.equal(report.match(/class="ag-finding"/g).length,9);
 assert.equal(report.match(/class="ag-bars"/g).length,9);
 assert.equal(report.match(/<svg class="ag-series"/g).length,3);
 assert.equal(report.match(/<img /g).length,4);
 assert.match(report,/755,246/);
 assert.match(report,/href="#risk-review"/);
 assert.doesNotMatch(report,/NaN|undefined/);
 for(const [n,{shapes,notes}] of slides.entries()){
  const body=n===0?[shapes[2][0]]:n===1?shapes[3]:n===6?shapes.slice(1,16).flat():shapes[n===4||n===5?2:1];
  for(const value of [...body,...notes])assert.ok(report.includes(value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')),value);
 }
});


test('All PPT wording is visible in its own chapter before opening any reviews or numeric details',()=>{
 const report=renderDetail('risk-agenda',data);
 const [intro,...panels]=report.split(/<section class="ag-section" data-rr-panel="\d+">/);
 const visible=markup=>markup.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g,'')
   .replace(/<[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
 const parts=[intro.split('<header class="ag-cover">')[1],...panels].map(visible);
 assert.equal(parts.length,slides.length);
 for(const [i,{shapes,notes,table}] of slides.entries()){
   // The presentation's repeating footer appears once on the web cover.
   const original=shapes.slice(0,i===0?undefined:i===1?-1:-2).flat();
   for(const line of [...original,...notes,...table.flat()]){
     if(line)assert.ok(parts[i].includes(line),'PPT '+(i+1)+'쪽 · '+line);
   }
   assert.doesNotMatch(parts[i],/AI 중간 평가|원문 도식 ·|공급망을 결정하는 기준이 어떻게 달라졌나/);
 }
 assert.match(panels[1],/class="ag-orbit"[\s\S]*<span>AI기술 혁명<\/span>/);
 assert.ok(panels[1].includes('File:Thesis-Antithesis-Synthesis.jpg'));
 assert.equal((panels[1].match(/<li>/g)||[]).length,slides[2].shapes[1].length);
});

test('Visual agenda opens only valid chapters and keeps the original and review separate',()=>{
 const report=renderDetail('risk-agenda',data);
 assert.deepEqual([...report.matchAll(/data-ag-goto="(\d+)"/g)].map(m=>Number(m[1])),[1,2,3,5,6,7,8,9]);
 for(const cls of ['ag-order','ag-river','ag-funding','ag-cycle','ag-actions','agx-net','agx-pair','agc-signal','agc-pair']) assert.ok(report.includes('class="'+cls+'"'),cls);
 assert.match(report,/설명용 가상 수치/);
 assert.match(report,/2025년 원문 가정/);
 assert.match(report,/75\.52조 원/);
 assert.match(report,/7\.55조 원/);
 assert.match(report,/2026\.12\.17 기준 · AI 중간 평가/);
 assert.equal(report.match(/<svg /g).length,report.match(/<\/svg>/g).length);
 assert.equal(report.match(/data-agx="7"/g).length,3);
 assert.equal(report.match(/data-agx="8"/g).length,2);
});

import {bindVisuals} from '../public/agenda-visuals.js';
test('Reported venture capital amounts use slide 5 totals at each selected percentage',()=>{
 const listeners=new Map(),root={addEventListener:(k,h)=>listeners.set(k,h),removeEventListener:k=>listeners.delete(k)};
 const release=bindVisuals(root);
 const bar={style:{}},readout={};
 const block={querySelectorAll:()=>[],querySelector:key=>key==='.ag-readout'?readout:bar};
 for(const [idx,rate,value] of [[1,'20%','151,049'],[2,'25%','188,811'],[0,'10%','75,525']]){
   const btn={dataset:{agRate:String(idx)},closest:()=>block};
   listeners.get('click')({target:{closest:key=>key==='[data-ag-rate]'?btn:null}});
   assert.equal(bar.style.width,rate);
   assert.ok(readout.innerHTML.includes(value+'억 원'));
 }
 release();
 assert.equal(listeners.size,0);
});

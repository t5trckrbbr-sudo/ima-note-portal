import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {computeVenturePlan as plan, deferralProfit, fundingChanges} from '../public/venture-plan.js';
import {renderDetail} from '../public/details.js';

const D=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));

test('The five risks retain the existing checkbox and the Q&A alongside the two reports',()=>{
  const risk=renderDetail('pension-risk',D);
  assert.equal(risk.match(/data-risk-row=/g).length,5);
  const first=risk.split('data-risk-id="venture-sourcing"')[1].split('</article>')[0];
  for(const href of ['#venture-plan','#invest','?q=guide-sizing-growth#questions'])assert(first.includes(`href="${href}"`));
  assert(first.includes('data-check="venture-sourcing"'));
  assert.match(risk,/href="#rate-response"/);
  assert.match(renderDetail('rate-response',D),/href="#venture-plan"/);
});
test('Quarterly need and deployable funds are measured separately',()=>{
  const r=plan();
  assert.deepEqual([r.beforeGap,r.target,r.cut,r.reduction,r.gap,r.extra],[1000,5000,3500,700,300,1500]);
  const one=plan({other:6500});
  assert.deepEqual([one.cut,one.reduction,one.improvement,one.surplus],[10000,2000,1000,1000]);
  assert.equal(plan({eligible:62500}).improvement,0);
  assert.equal(plan({reserve:200}).target,6000);
  assert.equal(plan({delta:-200}).gap,500);
});
test('Only IMA deposits across the closing date and lost subscriptions affect the following quarter',()=>{
  assert.equal(plan({timing:1}).reduction,plan({timing:0}).reduction);
  assert.equal(plan({timing:1,retained:100}).reduction,0);
  assert.equal(plan({timing:2,retained:0}).reduction,800);
  assert.equal(plan({retained:100}).reduction,600);
  for(let close=0;close<5;close++){
    const s=plan({close,other:6500});
    assert.equal(s.quarter,close===4?'2028년 1분기':`2027년 ${close+1}분기`);
    assert.equal(s.reduction,close===4?2500:2000);
  }
});
test('Scenarios reject impossibilities and handle a zero base',()=>{
  for(const v of [{close:5},{timing:-1},{offer:260001},{tranche:40001},{eligible:NaN},{retained:101},{other:300000},{delta:-59001},{offer:-1}]){
    assert.throws(()=>plan(v),RangeError);
  }
  const r=plan({tranche:0,offer:0,note:0,ima:0,eligible:0});
  assert.equal(r.gap,0);
  assert.equal(r.extra,0);
});
test('A separate 30-day funding delay has 91 days of assumed relief only if investment is constrained',()=>{
  const inputs={deferred:10000,realized:100,spread:53.7,holding:91,delay:30,deployed:100,margin:100,cost:0};
  const p=deferralProfit(inputs);
  assert.deepEqual([p.saved,p.lost,p.net,p.breakEven].map(x=>x.toFixed(2)),['2.68','8.22','-5.54','32.58']);
  assert.equal(deferralProfit({...inputs,realized:0}).saved,0);
  assert.equal(deferralProfit({...inputs,deployed:0}).breakEven,null);
  assert.equal(deferralProfit({...inputs,realized:50}).avoided,1000);
  assert.throws(()=>deferralProfit({...inputs,delay:0}),RangeError);
});
test('DART growth shares use unrounded trust balances and both report modes include all nine steps',()=>{
  const rows=fundingChanges(D.ventureFundingEvidence.balances);
  assert.deepEqual(rows.map(x=>x.imaPct.toFixed(1)),['89.8','23.3','15.8']);
  const html=renderDetail('venture-plan',D);
  for(const attr of ['data-rr-step','data-rr-panel'])assert.equal(html.split(attr+'=').length,10);
  assert.match(html,/제4-102조의10#regulations/);
  assert.match(html,/2,963억 원/);
  assert.match(html,/900억 원|1,500억 원/);
  assert.match(html,/data-rr-mode="slide"/);
  assert.doesNotMatch(html,/\b(?:undefined|NaN|Infinity)\b/);
  for(const name of ['venture-plan-2027.pdf','venture-plan-2027.pptx','venture-scenarios-2027.xlsx']){
    assert(html.includes('./'+name));
    assert(fs.statSync(new URL('../public/'+name,import.meta.url)).size>10000);
  }
});

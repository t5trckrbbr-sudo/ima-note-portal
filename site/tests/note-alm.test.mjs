import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {compareTerms} from '../public/note-alm.js';
import {reviewStatus} from '../public/risk-byline.js';

import {fundingModel} from '../public/note-alm-simulation.js';
const data = JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const html = renderDetail('note-alm',data);
const list = renderDetail('pension-risk',{});
const source = file => readFileSync(new URL('../public/'+file,import.meta.url),'utf8');

test('ALM is a separate review item and searchable report with two questions',()=>{
  const row = list.match(/<article data-risk-row="검토안" data-risk-id="note-alm".*?<\/article>/s)[0];
  for(const text of ['발행어음 ALM','성과급','1년물',reviewStatus]) {
    assert.ok(row.includes(text),text);
    assert.ok(html.includes(text),text);
  }
  assert.equal(list.match(/data-check="note-alm"/g).length,1);
  assert.match(row,/href="#note-alm"/);
  assert.match(source('app.js'),/\['note-alm', '발행어음 ALM/);
  assert.match(source('app.js'),/내부이전금리.*id:'note-alm'/);
  assert.match(source('index.html'),/href="note-alm.css"/);
  assert.equal(html.match(/data-rr-panel=/g).length,4);
  assert.equal(html.match(/data-rr-step=/g).length,4);
  for(const link of ['#pension-risk','#cash-buffer','?view=funding-mix#rate-response','?view=daily-outflow#rate-response']) {
    assert.ok(html.includes('href="'+link+'"'));
  }
  assert.doesNotMatch(html,/NaN|undefined|\.pptx|\.xlsx|file:\/\//);
});

test('Income allocation is distinguished from the hypothetical bonus change and FTP assumption',()=>{
  for(const text of ['가상 비교','800억 원','830억 원','130억 원','30억 원이 더 남는다','3.10% + 0.45%p = 3.55%','45bp는 검증','2026.11.30','60~90일물','고시금리가 같다면','ΔNII','ΔEVE']) {
    assert.ok(html.includes(text),text);
  }
});

test('Fixed funding volume, separate interest and non-renewal stresses, no rounding before comparison',()=>{
  const base=compareTerms(100,60);
  assert.equal(base.annualSaving,2.5);
  assert.equal(base.incomeChange.toFixed(2),'-2.71');
  assert.equal(base.extraOutflow,400);
  assert.deepEqual(compareTerms(0,100),{annualSaving:2.5,incomeChange:2.5,extraOutflow:0});
  assert.equal(compareTerms(100,0).incomeChange,base.incomeChange);
  assert.equal(compareTerms(200,60).extraOutflow,400);
  assert.ok(compareTerms(48,60).incomeChange>0 && compareTerms(49,60).incomeChange<0);
  assert.ok(html.includes('−2.71억 원') && html.includes('400억 원'));
});

test('Global cases distinguish supervisory gaps, survival assumptions and modeled NII/EVE changes',()=>{
  for(const name of ['보스턴','HDFC','ASB','노무라','모건스탠리','도이체방크','캐나다 TD','맥쿼리','F.N.B.','냇웨스트','피프스서드']) assert.ok(html.includes(name),name);
  assert.match(html,/3개월 \(90일\).*10~20%.*15%.*0\.4%/);
  assert.match(html,/1년 \(360일\).*25~35%.*30%.*20\.4%/);
  assert.match(html,/분모는 충격 전 EVE/);
  assert.match(html,/−2\.2%에서 −4\.4%/);
  assert.match(html,/30일과 1년/);
  assert.equal(html.match(/class="alm-refs"/g).length,11);
  assert.ok(html.includes('ab-2018-07#page=5'));
  for(const [,href] of html.matchAll(/href="(https:[^"]+)"/g)) assert.ok(!href.includes('chatgpt.com/space'));
});

const model = fundingModel(data.rateResponseEvidence);
test('Funding mixes reproduce the original balance, contractual runoff crossing and separate interest costs',()=>{
  assert.equal(model.balance,238733);
  assert.deepEqual(model.rates,[3.1,3.1,3.6,4.15]);
  for(const [d,a,c,diff] of [[0,0,0,0],[30,24985,22042,-2943],[90,74956,66126,-8830],[120,80842,81006,164],[180,92615,110766,18150],[365,128916,128916,0]]) {
    assert.deepEqual(Object.values(model.due(d)).map(Math.round),[a,c,diff]);
  }
  assert.ok(model.due(119).delta<0 && model.due(120).delta>0);
  assert.ok(Math.abs(model.due(model.cross).delta)<1e-7);
  assert.equal(model.cross.toFixed(2),'119.45');
  assert.equal((model.cost('A')-model.cost('C')).toFixed(1),'17.9');
  for(const text of ['17.9억 원 절감','8,830억 원 감소','18,150억 원 증가','10.07%','9,994억 원','8,817억 원','2026.12.02','2026년 4분기 잠정']) assert.ok(html.includes(text),text);
});

test('30-day stress varies independently of the gross ladder and handles zero and infeasible lower bounds',()=>{
  const base=model.stress(60,10000);
  assert.deepEqual([base.a,base.c].map(Math.round),[9994,8817]);
  assert.deepEqual([0,10,20,30].map(p=>base.minimumYearShare(p).toFixed(2)),['29.98','23.34','16.70','10.07']);
  assert.equal(model.stress(100,0).minimumYearShare(0),0);
  assert.equal(model.stress(0,0).minimumYearShare(30),null);
  assert.equal(model.stress(60,5000).minimumYearShare(30),null);
  assert.equal(model.stress(60,30000).minimumYearShare(0),0);
  for(const half of [0,10,20,30]){
    const year=base.minimumYearShare(half);
    const need=238733*.4*((54-half-year)/100*30/90+half/100*30/180+year/100*30/365);
    assert.ok(Math.abs(need-10000)<1e-7);
  }
  assert.equal(model.stress(0,0).a,model.due(30).a);
  assert.equal(model.stress(100,0).c,0);
});

test('The dated case never silently switches to new rates or a different quarter',()=>{
  assert.equal(fundingModel({...data.rateResponseEvidence,kisQuarterlyFunding:[]}),null);
  assert.equal(fundingModel({...data.rateResponseEvidence,kisRetail:{...data.rateResponseEvidence.kisRetail,effectiveDate:'2027-01-01'}}),null);
  assert.ok(renderDetail('note-alm',{}).includes('계산을 보류'));
});

test('Permanent parallel shock and independent five-point conversions use the original rate ladder',()=>{
  assert.equal(model.switchBp.toFixed(1),'38.4');
  assert.deepEqual(model.conversions.map(r=>[r.days,r.premium.toFixed(1),Math.round(r.relief),r.breakEven.toFixed(2)]),
    [[90,'125.3',1199,'4.49'],[180,'65.7',403,'4.69'],[270,'23.9',138,'4.72']]);
  assert.ok(html.includes('38.4bp 상승') && html.includes('270일 (3.95%)'));
});

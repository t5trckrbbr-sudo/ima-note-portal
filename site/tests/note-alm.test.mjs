import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {compareTerms} from '../public/note-alm.js';
import {dealerReview,findDealerCases,pools} from '../public/note-alm-cases.js';
import {fundingPeers,liquidityReview} from '../public/note-alm-liquidity.js';
import {reviewStatus} from '../public/risk-byline.js';

import {loanReturn,retentionValue,outflowStress} from '../public/note-alm-returns.js';
import {fundingModel,carryCost} from '../public/note-alm-simulation.js';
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
  assert.equal(html.match(/data-rr-panel=/g).length,9);
  assert.equal(html.match(/data-rr-step=/g).length,9);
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

test('Added analysis keeps report navigation and published performance metrics separate',()=>{
  const panels=[...html.matchAll(/data-rr-panel="(\d+)"/g)].map(m=>m[1]);
  assert.deepEqual(panels,['0','1','2','3','4','5','6','7','8']);
  assert.deepEqual([...html.matchAll(/data-rr-step="(\d+)"/g)].map(m=>m[1]),panels);
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.match(source('app.js'),/RAROC.*역스트레스.*id:'note-alm'/);
  for(const text of ['2026.12.30','산탄데르','19.89%','15,526 ÷ 평균 경제자본 78,052','15,500 ÷ 평균 위험가중자산 634,020','2.44%','6,160','27.83%','JP모건','DBS','전액 상쇄','1,103.76억','−2.00억 원','연 순보유비율','24.66bp','109.48%','111.22%','99.78%','101.47%']) assert.ok(html.includes(text),text);
  for(const link of ['san-20251231.htm','jpm-20251231.htm','dbs-ar-2025.pdf#page=35','bac-20251231.htm','sr1603a1.pdf']) assert.ok(html.includes(link));
});
const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-7,value+' != '+expected);
test('First-year loan separates the risk-adjusted margin, capital charge and binding liquidity gate',()=>{
  const base=loanReturn(45,120);
  for(const [k,n] of Object.entries({ftp:3.55,spread:2.1,profit:18,capitalCost:14.4,raroc:15,economicProfit:3.6,minRate:5.74,maxPremium:81})) near(base[k],n);
  near(loanReturn(81,120).economicProfit,0);
  near(loanReturn(45,150).economicProfit,0);
  assert.ok(loanReturn(0,250).maxPremium<0);
  assert.match(html,/54.96%에서 56.49%/);
  assert.match(html,/예시 한도 45%/);
});
test('Rate paid across the entire balance versus funding saved only on incremental retention',()=>{
  assert.deepEqual(retentionValue(10,2000),{paid:10,avoided:8,net:-2,minimum:2500});
  assert.equal(retentionValue(10,2500).net,0);
  assert.equal(retentionValue(40,10000).net,0);
  assert.equal(retentionValue(10,0).net,-10);
});
test('The 180-day buffer uses unrounded original maturities and the selected holding period',()=>{
  const base=carryCost(model,60,100,365,25);
  near(base.saved,17.904975);
  near(base.buffer,7260.09945205);
  near(base.net,-.24527363);
  assert.deepEqual([base.runoff30,base.runoff90,base.runoff180].map(Math.round),[-1177,-3532,7260]);
  assert.equal(base.threshold.toFixed(2),'24.66');
  near(carryCost(model,60,100,365,base.threshold).net,0);
  assert.equal(carryCost(model,60,100,30,25).net.toFixed(2),'16.41');
  near(carryCost(model,60,50,365,25).cost,base.cost/2);
  for(const [r,share] of [[100,100],[60,0]]) {
    const v=carryCost(model,r,share,365,25);
    assert.equal(v.threshold,null);
    near(v.net,base.saved);
  }
});
test('Interpretation of concentrated outflows changes the alert without changing liquid assets',()=>{
  const {overlay:a,total:b}=outflowStress(75,12);
  near(a.outflow,16820.86);near(a.margin,1594.14);near(a.warning,-87.946);
  assert.deepEqual([a,b].map(v=>v.coverage.toFixed(2)),['109.48','111.22']);
  const {overlay:c,total:d}=outflowStress(90,14);
  assert.deepEqual([c,d].map(v=>v.coverage.toFixed(2)),['99.78','101.47']);
  near(c.margin,-40.86);near(d.margin,267.14);
  near(outflowStress(90,c.threshold).overlay.margin,0);
  near(outflowStress(90,d.threshold).total.margin,0);
  assert.deepEqual([c.threshold.toFixed(2),a.outflow-b.outflow],['13.90',264]);
});

test('BOK sector test stays separate from the nine September company disclosures and slide navigation',()=>{
  const panel=liquidityReview();
  assert.ok(html.includes(panel));
  for(const text of ['검토중','48개사','403.3조 원','465.4조 원','62.1조 원','115.4%','100%를 밑돌았다','회사별 결과를 공개하지 않았다','2026년 9월 말','55.1%','121.6%','29.1%p','141.9%p','두 차례 차환','비율은 그대로','7·30·90·180일','11068040','20261113001340']) assert.ok(panel.includes(text),text);
  assert.match(html,/data-rr-step="4">한은·9사 비교/);
  assert.match(source('app.js'),/한은 스트레스 테스트.*\?view=alm-liquidity#note-alm/);
  assert.equal(new Set([...panel.matchAll(/fileName=rs([\d-]+).pdf/g)].map(m=>m[1])).size,9);
  assert.equal(panel.match(/#page=\d+/g).length,19);
});
test('Separate financing definitions reconcile to DART note 18 and the two 3-month denominators',()=>{
  const kis=fundingPeers[0];
  assert.equal(kis.short,26200+64428+21800+244714);
  assert.equal(kis.unmatched,424302);
  assert.equal(kis.equity,135522);
  assert.equal(kis.assets-kis.liabilities-kis.contingent,33682);
  assert.match(html,/24.47조 원\(68.5%\)/);
  assert.deepEqual(fundingPeers.map(r=>[r.name,...[r.share,r.leverage,r.coverage,r.adjusted].map(v=>Number(v.toFixed(1)))]),[
    ['한국투자',84.2,263.5,117.4,105.2], ['KB',71.9,220.1,119,104.6],
    ['키움',63.8,121.6,116.3,107.2], ['NH투자',59.7,147.9,121.6,107.5],
    ['신한투자',55.1,102.7,124.1,108.4], ['하나',54.5,99.9,119.9,104.4],
    ['삼성',54,70.6,117.7,105.4], ['미래에셋',53.4,164.1,115.1,112.9],
    ['메리츠',28.3,40.5,118.4,97.7]
  ]);
});

test('Dealer cases separate the final constraint, pre-emptive sales and survivors',()=>{
  const all=findDealerCases();
  assert.equal(new Set(all.map(c=>c.id)).size,22);
  assert.deepEqual(['cash','mixed','other','survived'].map(k=>findDealerCases('',k).length),[10,5,4,3]);
  const subset=all.filter(c=>c.kind!=='survived'&&!['bear','mer','cs'].includes(c.id));
  assert.equal(subset.length,16);
  assert.equal(subset.filter(c=>c.kind==='cash').length,8);
  assert.equal(new Set(all.map(c=>c.market)).size,7);
  assert.deepEqual(all.map(c=>c.date),all.map(c=>c.date).sort());
  for(const c of all){
    assert.ok(c.trigger && c.path && c.result && c.sources.length,c.firm);
    for(const [label,url] of c.sources) assert.ok(label && new URL(url).protocol==='https:');
  }
  assert.deepEqual(findDealerCases('mF global').map(c=>c.id),['mf']);
  assert.deepEqual(findDealerCases('크레디트 스위스','cash').map(c=>c.id),['cs']);
  assert.equal(findDealerCases('리먼브러더스','survived').length,0);
  assert.equal(findDealerCases('2008.09','survived').length,2);
});

test('Actual liquidity paths, modeled coverage, and ALM hypotheses stay distinct',()=>{
  const panel=dealerReview();
  assert.equal(panel.match(/data-ac-id=/g).length,22);
  const dealer=renderDetail('dealer-risk',data);
  assert.ok(dealer.includes(panel));
  assert.ok(!html.includes(panel));
  assert.match(dealer,/data-rr-step="1">IB 위기와 생존/);
  assert.match(html,/data-rr-step="5">당사 지급 시험/);
  assert.match(source('app.js'),/글로벌 증권사·IB 위기와 생존.*\?view=alm-cases#dealer-risk/);
  assert.match(list,/글로벌 증권사·IB 위기 19곳과 생존 3곳/);
  assert.deepEqual(pools.map(c=>(c.end*100/c.start).toFixed(1)),['16.1','3.4','42.3','47.5']);
  for(const text of ['검토중','19곳','16곳 중 8곳','업계 전체','스트레스 시나리오','78%','매입확약','결제 시각','중복 반영하지','7·30·90·180일','?view=alm-mix#note-alm','?view=alm-reverse#note-alm']){
    assert.ok(panel.includes(text),text);
  }
  assert.doesNotMatch(panel,/file:|\.xlsx|\.pptx|\/workspace\/|sandbox:/i);
});

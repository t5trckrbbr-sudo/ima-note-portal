import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {firmQuarterMetrics, renderIbSynchronizedExplorer} from '../public/curiosity.js';
import {renderDetail} from '../public/details.js';
import {resolveXraySpec} from '../public/xray.js';

const d = JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)));
const firms = d.promNoteDart202609;

test('September balance sheets and 9M income statements are separate from Q3-only and H1 figures',()=>{
  // Deposits (won), net operating revenue (100M won), expense ratio and annualized ROE (%).
  const expected = {
    kis:[17022918634087,31754.82,37.37,15.94],
    kb:[14385219584297,24169.81,41.83,12.10],
    mirae:[20367286000000,30273.37,52.53,12.13],
    nh:[14865815000000,29032.07,42.64,16.89],
    kiwoom:[22887088345603,24284.73,30.85,26.01],
    hana:[4499370698553,10435.65,55.40,6.38],
    shinhan:[7237997000000,16226.41,47.59,14.03],
    samsung:[19730061750402,25873.94,37.39,19.90],
    meritz:[9769899873529,17086.80,49.53,11.57]
  };
  assert.equal(firms.reduce((s,r)=>s+r.customerDepositsKrw,0),130765656886471);
  for (const r of firms) {
    const q=firmQuarterMetrics(r);
    const [dep,net,cost,roe]=expected[r.key];
    assert.equal(q.depositsTril,dep/1e12);
    assert.ok(Math.abs(q.netOperating9MEok-net)<.005);
    assert.ok(Math.abs(q.costRatio9MPct-cost)<.005);
    assert.ok(Math.abs(q.roe9MAnnualPct-roe)<.005);
    assert.ok(Math.abs(r.netInc9MEok-r.profit9MKrw.netIncome/1e8)<.051);
    assert.ok(Math.abs(r.opInc9MEok-r.profit9MKrw.operatingIncome/1e8)<.051);
    const rows=resolveXraySpec('firm:'+r.key,d).rows.flat().join(' ');
    assert.match(rows,/9월 말 별도 예수부채.*1~9월 별도 실적.*연환산 ROE/);
  }
  const html=renderIbSynchronizedExplorer(d);
  assert.match(html,/7~9월 한 분기[\s\S]*130\.77조 원/);
  assert.match(html,/1~9월 전사 실적[\s\S]*14,774\.8억[\s\S]*15\.9%[\s\S]*2025년 연간·2026년 상반기 실적 보기/);
  const pair=renderDetail('kis-mirae',d);
  assert.match(pair,/2026년 1~9월.*15\.9%.*12\.1%.*9개월 누적/);
  assert.match(pair,/3분기 보고서 · 발행어음 평잔.*21\.690조.*10\.274조/);
});

test('Company-disclosed funding averages and rates do not fill missing FISIS cells',()=>{
  const html=renderIbSynchronizedExplorer(d);
  const section=html.split('id="ib-q3-funding">')[1].split('</details>')[0];
  const data=firms.map(r=>r.fundingInQ3Report);
  assert.equal(data.filter(x=>x.rpAvgMil>0).length,9);
  assert.equal(data.filter(x=>x.promNoteAvgMil>0).length,7);
  assert.equal(data.filter(x=>x.publishedRatesPct).length,5);
  assert.equal(data.filter(x=>x.publishedRatesPct?.promNote).length,4);
  assert.equal(firms.find(r=>r.key==='nh').regLeveragePct,undefined);
  assert.equal(firms.find(r=>r.key==='kiwoom').liquidity3MPct,116);
  assert.deepEqual(firms.filter(r=>r.regLeveragePct).map(r=>r.regLeveragePct),[773.7,631.21,848.4]);
  for(const r of firms) assert.ok(section.includes('rcpNo='+r.rceptNo));
  assert.match(section,/21\.690조<\/td><td>—<\/td>.*21\.186조/s);
  assert.match(section,/8\.652조<\/td><td>3\.15%.*13\.232조/s);
  assert.match(section,/0\.008조<\/td><td>3\.50%/);
  assert.match(html,/6월 말 차입부채 472\.75조 원/);
  assert.equal(d.meta.fisisBaseMonth,'202606');
  assert.equal(d.globalKpis.promNoteIma26Q3ExactTril,61.33);
  assert.equal(d.globalKpis.promNoteIma26Q2ExactTril,58.54);
  assert.ok(renderDetail('sources',d).includes(d.meta.fisisNotice));
});

test('STEP 04 derives Q3 growth from paired bank disclosures only, preserving the SA047 breakdown',()=>{
  const rows=d.rateResponseEvidence.bankDisclosure202609;
  assert.deepEqual(rows.map(r=>[r.kfbCode,r.juneEok,r.septemberEok]),[
    [115,3850605,3908990],[117,3403398,3452494],[114,3262937,3320926],[112,3085208,3131990]
  ]);
  for (const b of d.rateResponseEvidence.majorBankLoans.banks) assert.equal(b.balances.at(-1).month,'202606');
  const section=obj=>renderDetail('rate-response',obj).split('id="rr-bank-disclosure">')[1].split('</details>')[0];
  assert.match(section(d),/9월 말 원화대출 1,381\.44조 원 · 3분기 \+21\.23조 원/);
  assert.match(section(d),/1,360\.21<\/td><td>1,381\.44<\/td><td>\+21\.23/);
  assert.equal(section(d).match(/kfb.or.kr\/publicdata\/business_regular_view.php/g).length,4);
  assert.match(section(d),/사모사채/);
  const shifted=structuredClone(d);
  shifted.rateResponseEvidence.bankDisclosure202609[0].juneEok+=10000;
  assert.match(section(shifted),/1,381\.44조 원 · 3분기 \+20\.23조 원/);
});

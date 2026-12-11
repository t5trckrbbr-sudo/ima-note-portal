import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderDetail } from '../public/details.js';
import {
  backtestFundingRate,
  RATE_RESPONSE_DEFAULTS,
  computeRateResponseSim,
  renderRateResponseReport
} from '../public/rate-response.js';

const D = JSON.parse(fs.readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'));

test('Risk Check (#pension-risk) merges funding competition & bear flattening into a single item routing to #rate-response', () => {
  const html = renderDetail('pension-risk', D);
  assert(html.includes('전체 5'));
  assert(html.includes('높음 3'));
  assert(html.includes('보통 2'));
  assert(html.includes('0 / 5 점검'));
  assert(html.includes('data-risk-id="rate-env-response"'));
  assert(html.includes('금리 환경에 따른 대응'));
  assert(html.includes('href="#rate-response"'));
  assert(html.includes('금리 환경 대응 보고서 열기 →'));
  assert(!html.includes('data-risk-id="funding-competition"'));
  assert(!html.includes('data-risk-id="bear-flattening"'));
  assert(!html.includes('?q=#rate-response#questions'));
  assert.doesNotMatch(html, /\b(?:undefined|NaN)\b/);
});

test('#rate-response storyline report renders all 9 steps, 2027 89T forecast competition, bank corporate flows, and controls cleanly', () => {
  const html = renderDetail('rate-response', D);
  assert.equal(html, renderRateResponseReport(D));
  assert(html.includes('id="rate-response-report"'));
  assert.equal((html.match(/data-rr-panel="/g) || []).length, 9);
  for (const token of [
    '기준금리 3.25%',
    '+29.7%',
    '61.33조',
    '89.0조',
    '+26.76조',
    '+17.74조',
    '66.3%',
    '78.4%',
    '개인사업자 제외',
    '선택지 ② · 발행 총량',
    '선택지 ③ · 조달 구성',
    '?q=제4-102조의8#regulations',
    'href="#pension-risk"'
  ]) {
    assert(html.includes(token), `missing token: ${token}`);
  }
  assert.doesNotMatch(html, /\b(?:undefined|NaN)\b/);
});

test('opening leaves amounts for later, pension is collapsed and the legal basis precedes the calculator', () => {
  const html = renderRateResponseReport(D);
  const opening = html.slice(html.indexOf('<section class="rr-hero">'), html.indexOf('<!-- STEP 02'));
  assert.doesNotMatch(opening, /[\d.]+\s*(%|bp|조 원|억 원)/i);
  assert.match(opening, /선택지 ① · 자산 운용[\s\S]*선택지 ② · 발행 총량[\s\S]*선택지 ③ · 조달 구성/);
  assert.match(html, /<details id="rr-pension" class="rr-disclosure"><summary>퇴직연금/);
  assert(html.indexOf('id="rr-liquidity-basis"') < html.indexOf('id="rr-note-total"'));
  assert.match(html, /제4-102조의8 제6항/);
  assert.match(html, /기타예금.*지급준비율/);
  assert.doesNotMatch(html, /추가 이익 0원|판정: 시간이 걸림|②-A|②-B/);
});

test('the qualitative overview connects flattening and loan spreads to all three choices before step one', () => {
  const html = renderRateResponseReport(D);
  const layout = /<section class="rr-hero">[\s\S]*?<\/section>\s*<figure id="rr-rate-overview"[^>]*>([\s\S]*?)<\/figure>\s*<section[^>]*data-rr-panel="0"/.exec(html);
  assert.ok(layout, 'the overview belongs between the report title and step one');
  const figure = layout[1];
  assert.match(figure, /금리곡선 평탄화[\s\S]*기업여신 가산금리 압박[\s\S]*순이자마진\(NIM\)[\s\S]*하락 압력/);
  assert.match(figure, /①<\/span> 운용자산 교체[\s\S]*②<\/span> 외형 확대 속도 조절[\s\S]*③<\/span> 수시물 비중 확대/);
  assert.doesNotMatch(figure.replace(/<[^>]*>/g, ''), /[\d.]+\s*(%|bp|억|조 원)/i);
  assert.equal((figure.match(/<svg /g) || []).length, 1);
  const factors = Object.fromEntries([...figure.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g)].map(match => [match[1], match[2]]));
  assert.match(factors['단기금리 상승'], /전쟁.*반도체.*2026~2027년.*한국은행.*매파/);
  assert.match(factors['장기금리 상승 제한'], /호황의 지속 여부.*중장기 물가.*안정/);
  assert.match(factors['가계대출 억제 · 기업금융 확대'], /주택담보대출 위험가중치 하한.*생산적 금융.*모험자본 공급 의무/);
  assert.match(factors['저리 지원 · 운용 경쟁 심화'], /국민성장펀드의 저리대출.*은행·증권사.*가산금리/);
  assert.match(figure, /단기 어음 차환비용.*장단기 금리차.*기업여신 가산금리.*조달비 상승분/);
  const sources = /<details class="rr-disclosure rr-overview-sources">([\s\S]*?)<\/details>/.exec(figure);
  assert.ok(sources);
  for (const id of ['85432', '85692', '88337']) assert.ok(sources[1].includes('https://www.fsc.go.kr/no010101/' + id));
});

test('step three distinguishes licence years and shows the actual price, term, volume and sources of each promotion', () => {
  const html = renderRateResponseReport(D);
  const step = html.slice(html.indexOf('id="rr-sec-2"'), html.indexOf('id="rr-sec-3"'));
  const panelStart = step.indexOf('id="rr-note-promo-evidence"');
  const earlierStart = step.indexOf('<details id="rr-earlier-issuers"');
  const pensionStart = step.indexOf('<details id="rr-pension"');
  assert.ok(panelStart > 0 && panelStart < earlierStart && earlierStart < pensionStart);
  const current = step.slice(panelStart, earlierStart);
  const earlier = step.slice(earlierStart, pensionStart);
  assert.match(current, /삼성증권[\s\S]*?연 4\.30%[\s\S]*?1,000억 원[\s\S]*?3\.95%보다 35bp[\s\S]*?연 5\.50%[\s\S]*?2~90일/);
  assert.match(current, /메리츠증권[\s\S]*?연 5\.00%[\s\S]*?6개월[\s\S]*?연 5\.90%[\s\S]*?1년[\s\S]*?100만~300만 원/);
  assert.deepEqual([...earlier.matchAll(/<h4>([^<]+)<\/h4>/g)].map(m => m[1]), ['하나증권','키움증권','신한투자증권']);
  for (const firm of [...D.promissoryNoteSpecialOffers2026.licensed2026, ...D.promissoryNoteSpecialOffers2026.licensed2025]) {
    const card = step.split('<h4>' + firm.name + '</h4>')[1].split('</article>')[0];
    for (const offer of firm.offers) {
      assert.ok(card.includes('<time datetime="' + offer.saleStart + '">') && card.includes(offer.term));
      assert.ok(card.includes(offer.customerTerms) && card.includes(offer.issueLimitEok.toLocaleString('ko-KR') + '억 원'));
    }
    for (const source of firm.sources) assert.ok(card.includes('href="' + source.url + '"'));
  }
});

test('step four keeps the P5 approval, the drawn loan and the interest rate in the disclosure distinct', () => {
  const html = renderRateResponseReport(D);
  const step = html.slice(html.indexOf('id="rr-sec-3"'), html.indexOf('id="rr-sec-4"'));
  assert.ok(step.includes('id="rr-growth-fund-loan"'));
  assert.match(step, /삼성전자 평택 P5[\s\S]*?2026-02-26[\s\S]*?승인액[\s\S]*?2\.5조 원[\s\S]*?국고채 수준/);
  assert.match(step, /2026-09-30[\s\S]*?실제 차입잔액[\s\S]*?5,000억 원[\s\S]*?승인액의 20%[\s\S]*?한국산업은행 등[\s\S]*?3\.8~4\.5%[\s\S]*?2031\.09\.16/);
  const loan = D.nationalGrowthFundP5Loan2026;
  assert.equal(loan.fundShareEok + loan.bankShareEok, loan.approvedEok);
  for (const source of loan.sources) assert.ok(step.includes('href="' + source.url + '"'));
});

test('backtest aligns quarterly standalone note funding costs with calendar-day BOK averages', () => {
  const result = backtestFundingRate(D);
  assert.equal(result.rows.length, 34);
  assert.equal(result.rows[0].quarter, '201803');
  assert.equal(result.rows.at(-1).quarter, '202606');
  assert.equal(result.median.toFixed(1), '32.0');
  assert.equal(result.mean.toFixed(1), '35.2');
  assert.equal(result.mae.toFixed(1), '14.7');
  const transition = result.rows.find(r => r.quarter === '202303');
  assert.equal(transition.actual, 4.29);
  assert.equal(transition.policy.toFixed(4), ((12*3.25+78*3.5)/90).toFixed(4));
  assert.equal(transition.spread.toFixed(1), '82.3');
  const absent = {fundingRate10YrDataset2016_2026:{quarterlyFirmRates:[{baseMonth:'202606',notePct:{kis:null}}]}};
  assert.deepEqual(backtestFundingRate(absent), {rows:[]});
  const html = renderRateResponseReport(D);
  for (const expected of ['3.80%', '4.05%', '4.30%', '4.55%', '625억 원']) assert(html.includes(expected));
});

test('25T example reconciles funding savings, buffer carry and the independent 400bp sovereign return', () => {
  const s = computeRateResponseSim();
  assert.equal(s.totalTril, RATE_RESPONSE_DEFAULTS.totalNoteTril);
  assert.equal(s.targetDemandTril, 15);
  assert.equal(s.shiftedTril, 2.5);
  assert.equal(s.onePctEok, 1500);
  assert.equal(s.totalBufferEok, 15000);
  assert.equal(s.krwFloorEok, 10500);
  assert.equal(s.fxRecognizedEok, 4500);
  assert.equal(s.fxAddonEok, 180);
  assert.equal(Math.round(s.fxMarketValueEok), 4737);
  assert.equal(s.weightedSavingBp.toFixed(1), '8.3');
  assert.equal(s.oneYearSavingBp.toFixed(1), '12.0');
  assert.equal(s.grossWeightedEok.toFixed(1), '207.6');
  assert.equal(s.grossOneYrEok.toFixed(1), '300.0');
  assert.equal(s.extraCashDragEok, 25);
  assert.equal(s.combinedWeightedEok.toFixed(1), '362.6');
  assert.equal(s.combinedOneYrEok.toFixed(1), '455.0');
});

test('mix and buffer effects can each be isolated; controls preserve 7% KRW and 10% total', () => {
  const onlyMix = computeRateResponseSim({fxCapPct:0});
  assert.equal(onlyMix.fxAddonEok, 0);
  assert.equal(onlyMix.combinedWeightedEok, onlyMix.netShiftWeightedEok);
  assert.equal(onlyMix.krwFloorEok, onlyMix.totalBufferEok);
  const onlyAsset = computeRateResponseSim({targetDemandPct:50});
  assert.equal(onlyAsset.grossWeightedEok, 0);
  assert.equal(onlyAsset.extraCashDragEok, 0);
  assert.equal(onlyAsset.combinedOneYrEok, onlyAsset.fxAddonEok);
  const noPickup = computeRateResponseSim({fxPickupBp:0});
  assert.equal(noPickup.fxAddonEok, 0);
  const capped = computeRateResponseSim({totalNoteTril:20,targetDemandPct:55,fxCapPct:10});
  assert.equal(capped.targetDemandTril, 11);
  assert.equal(capped.fxRecognizedEok, 3300);
  assert.equal(capped.krwFloorEok, 7700);
  assert.deepEqual(computeRateResponseSim({totalNoteTril:'',targetDemandPct:NaN,fxPickupBp:'bad'}), computeRateResponseSim());
});

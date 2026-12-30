import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderQaVisual } from '../public/qa-visuals.js';
import { firmQuarterMetrics, renderIbSynchronizedExplorer, renderHouseholdWealthPage } from '../public/curiosity.js';
import { resolveXraySpec } from '../public/xray.js';
import { renderDetail } from '../public/details.js';
import {
  backtestFundingRate,
  majorBankLending,
  assessLiquidity,
  transitionByTerm,
  renderSimSummaryHtml,
  RATE_RESPONSE_DEFAULTS,
  computeRateResponseSim,
  renderRateResponseReport
} from '../public/rate-response.js';

const D = JSON.parse(fs.readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'));

test('Risk Check (#pension-risk) merges funding competition & bear flattening into a single item routing to #rate-response', () => {
  const html = renderDetail('pension-risk', D);
  assert(html.includes('전체 10'));
  assert(html.includes('높음 3'));
  assert(html.includes('보통 2'));
  assert(html.includes('0 / 10 점검'));
  assert(html.includes('data-risk-id="rate-env-response"'));
  assert(html.includes('금리 환경에 따른 대응'));
  assert(html.includes('href="#rate-response"'));
  assert(html.includes('금리 환경 대응 보고서 열기 →'));
  assert(!html.includes('data-risk-id="funding-competition"'));
  assert(!html.includes('data-risk-id="bear-flattening"'));
  assert(!html.includes('?q=#rate-response#questions'));
  assert.doesNotMatch(html, /\b(?:undefined|NaN)\b/);
});

test('#rate-response storyline report renders all 9 steps, 2027 89T forecast competition, household and business lending, and controls cleanly', () => {
  const html = renderDetail('rate-response', D);
  assert.equal(html, renderRateResponseReport(D));
  assert(html.includes('id="rate-response-report"'));
  assert.equal((html.match(/data-rr-panel="/g) || []).length, 9);
  for (const token of [
    '기준금리 3.25%',
    '+29.7%',
    '61.33조',
    '89.0조',
    '17.74조 원',
    '66.3%',
    '84.2%',
    '56.6%',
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
  assert.doesNotMatch(opening, /조달비를 줄이면서도|rr-emphasis|rr-hero-sub/);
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
  const firstView = figure.slice(0,figure.indexOf('<details'));
  assert.match(firstView, /금리곡선 평탄화[\s\S]*단기금리[\s\S]*기업대출 경쟁 심화[\s\S]*기업여신 가산금리 하락[\s\S]*순이자마진\(NIM\)[\s\S]*축소 압력/);
  assert.match(firstView, /운용자산 교체[\s\S]*외형 확대 속도 조절[\s\S]*수시물 비중 확대/);
  assert.doesNotMatch(firstView, /<p\b|<dl\b|<dd\b|<details\b/);
  assert.doesNotMatch(figure.replace(/<[^>]*>/g, ''), /[\d.]+\s*(%|bp|억|조 원)/i);
  const drivers = firstView.split('<ul')[1].split('</ul>')[0];
  const choices = firstView.split('<ol')[1].split('</ol>')[0];
  assert.equal((drivers.match(/<li>/g)||[]).length,2);
  assert.equal((choices.match(/<li>/g)||[]).length,3);
  assert.match(firstView, /<svg[^>]*role="img" aria-label="개념도[^"]*조달금리[^"]*운용금리[^"]*좁아집니다/);
  assert.match(firstView, />운용금리<\/text>[\s\S]*>조달금리<\/text>/);
  assert.equal((firstView.match(/class="rr-overview-wire"/g)||[]).length,2);
  const factors = Object.fromEntries([...figure.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g)].map(match => [match[1], match[2]]));
  assert.match(factors['단기금리 상승'], /전쟁.*반도체.*2026~2027년.*한국은행.*매파/);
  assert.match(factors['장기금리 상승 제한'], /호황의 지속 여부.*중장기 물가.*안정/);
  assert.match(factors['가계대출 억제 · 기업금융 확대'], /주택담보대출 위험가중치 하한.*생산적 금융.*모험자본 공급 의무/);
  assert.match(factors['저리 지원 · 운용 경쟁 심화'], /국민성장펀드의 저리대출.*은행·증권사.*가산금리/);
  const sources = /<details class="rr-disclosure rr-overview-sources">([\s\S]*?)<\/details>/.exec(figure);
  assert.ok(sources);
  assert.ok(sources[1].includes('class="rr-overview-factors"'));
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

test('25T example reconciles funding savings, buffer carry and the 400bp return on released cash', () => {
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
  assert.equal(s.addedBufferEok, 2500);
  assert.equal(s.extraCashDragEok, 100);
  assert.equal(s.combinedWeightedEok.toFixed(1), '287.6');
  assert.equal(s.combinedOneYrEok.toFixed(1), '380.0');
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
  assert.equal(noPickup.extraCashDragEok,0);
  assert.equal(noPickup.combinedWeightedEok,noPickup.grossWeightedEok);
  const capped = computeRateResponseSim({totalNoteTril:20,targetDemandPct:55,fxCapPct:10});
  assert.equal(capped.targetDemandTril, 11);
  assert.equal(capped.fxRecognizedEok, 3300);
  assert.equal(capped.krwFloorEok, 7700);
  assert.deepEqual(computeRateResponseSim({totalNoteTril:'',targetDemandPct:NaN,fxPickupBp:'bad'}), computeRateResponseSim());
});

test('policy phases come from actual changes, including unchanged quarters just after a hike', () => {
  const {phases,withinTen,recentMedian,rows} = backtestFundingRate(D);
  assert.deepEqual(phases.map(({phase,count,median})=>[phase,count,median.toFixed(1)]),
    [['인상',8,'35.7'],['동결',19,'31.0'],['인하',7,'47.4']]);
  assert.equal(withinTen,17);
  assert.equal(recentMedian.toFixed(1),'24.4');
  assert.equal(rows.find(r=>r.quarter==='201903').phase,'동결');
  assert.equal(rows.find(r=>r.quarter==='202412').phase,'인하');
  assert.equal(rows.find(r=>r.quarter==='202212').phase,'인상');
  assert.equal(rows.find(r=>r.quarter==='202412').policy.toFixed(6),'3.184783');
});

test('dated sources separate nominal GDP and corporate balances from the 15-month forecast', () => {
  const html=renderRateResponseReport(D);
  for (const text of ['+6.3%', '+3.3%', '−0.1%', '867.3조', '12월 9일', '15개월간', '2026.1H 잔액 순증',
    '2026.12.02', '105bp', '3.10%', '4.15%']) {
    assert.ok(html.includes(text), text);
  }
  for (const id of ['11067596','11067084','48103']) assert.ok(html.includes(id));
  assert.doesNotMatch(html,/신규분|867\.5조|\b(?:NaN|undefined|Infinity)\b/);
  assert.equal(new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])).size,[...html.matchAll(/\bid="/g)].length);
  assert.ok(html.includes('당사 실측치나 내부 한도를 뜻하지 않습니다'));
});

test('retail renewal by term, incremental premium and breakeven are distinct from the peer baseline', () => {
  const retail=D.rateResponseEvidence.kisRetail;
  assert.equal(retail.effectiveDate,'2026-12-02');
  const base=transitionByTerm(computeRateResponseSim(),retail);
  assert.deepEqual(base.map(r=>r.gapBp),[0,50,85,105]);
  assert.deepEqual(base.map(r=>r.net),[-100,25,112.5,162.5]);
  assert.equal(base[0].breakEvenBp,null);
  assert.equal(base[1].breakEvenBp,2.5);
  const s=computeRateResponseSim({premiumBp:10,premiumBalanceTril:10,selectedTerm:1});
  assert.equal(s.premiumCostEok,100);
  assert.equal(transitionByTerm(s,retail)[1].net,-75);
  assert.match(renderSimSummaryHtml(s,retail),/id="rr-combined"[^>]*>\+105억 원/);
  assert.equal(computeRateResponseSim({premiumBalanceTril:25}).premiumBalanceTril,15);
  assert.equal(transitionByTerm(computeRateResponseSim({premiumBalanceTril:0}),retail)[1].breakEvenBp,null);
});

test('standalone recognition and incremental benefit reconcile across both deployment paths', () => {
  const s=computeRateResponseSim();
  assert.equal(s.baseReleasedEok,3750);
  assert.equal(s.extraReleasedEok,750);
  assert.equal(s.baseFxEok,150);
  assert.equal(s.extraFxEok,30);
  assert.equal(s.initialKrwEok-s.krwFloorEok,2000);
  assert.ok(renderSimSummaryHtml(s).includes('+287.6억 원'));
  for(const targetDemandPct of [50,60,71,80]) for(const fxCapPct of [0,0.5,2,3]) {
    const item=computeRateResponseSim({totalNoteTril:24.47,targetDemandPct,fxCapPct,premiumBp:10});
    assert.ok(Math.abs(item.fxRecognizedEok-item.baseReleasedEok-item.extraReleasedEok)<1e-8);
    assert.ok(Math.abs(item.fxAddonEok-item.baseFxEok-item.extraFxEok)<1e-8);
    assert.ok(Math.abs(item.netShiftWeightedEok+item.baseFxEok+item.extraFxEok-item.combinedWeightedEok)<1e-8);
    assert.doesNotMatch(renderSimSummaryHtml(item),/NaN|undefined|Infinity/);
  }
});

test('step seven adds reinvestment income once and nests the existing and increased balances under it', () => {
  const html = renderSimSummaryHtml(computeRateResponseSim());
  const [summary, breakdown] = html.split('id="rr-reinvestment-detail"');
  const amounts = [...summary.matchAll(/id="(rr-funding-net|rr-cash-cost|rr-fx-income|rr-combined)"[^>]*>([^<]*)</g)];
  assert.deepEqual(amounts.map(match => match.slice(1)), [
    ['rr-funding-net', '+207.6억 원'], ['rr-cash-cost', '−100억 원'],
    ['rr-fx-income', '+180억 원'], ['rr-combined', '+287.6억 원']
  ]);
  assert.doesNotMatch(summary, /두 조치를 병행한 추가분|외화국채 인정만|\b(?:30|150)억 원/);
  assert.match(breakdown, /기존 수시물.*?3,750억 원.*?150억 원/s);
  assert.match(breakdown, /늘린 수시물.*?750억 원.*?30억 원/s);
  assert.match(breakdown, /합계.*?4,500억 원.*?180억 원/s);
  const noRecognition = renderSimSummaryHtml(computeRateResponseSim({fxCapPct:0}));
  assert.match(noRecognition, /id="rr-fx-income">0억 원/);
  assert.match(noRecognition, /id="rr-combined"[^>]*>\+107\.6억 원/);
  assert.doesNotMatch(noRecognition, /30억 원|750억 원/);
});

test('KRW headroom is tested before FX settlement and never assumes current-day treasury proceeds', () => {
  const s=computeRateResponseSim();
  const a=assessLiquidity(s);
  assert.deepEqual([a.dueEok,a.surplusEok,a.maxFxPct,a.usableFxEok,a.feasibleIncomeEok],[12000,-1500,2,3000,120]);
  assert.deepEqual([5,6,7,8,10].map(x=>assessLiquidity(s,x).surplusEok),[3000,1500,0,-1500,-4500]);
  assert.equal(assessLiquidity(s,0).maxFxPct,3);
  assert.equal(assessLiquidity(s,10).maxFxPct,0);
  assert.equal(assessLiquidity(s,11).residualShortfallEok,1500);
  assert.equal(assessLiquidity(computeRateResponseSim({fxCapPct:1})).usableFxEok,1500);
  const liquid=assessLiquidity(computeRateResponseSim({otherKrwEok:2250,safetyEok:750}));
  assert.equal(liquid.surplusEok,0);
  assert.equal(liquid.maxFxPct,3);
  const constrained=assessLiquidity(computeRateResponseSim({otherKrwEok:500,safetyEok:1250}));
  assert.equal(constrained.maxFxPct,1.5);
  assert.equal(constrained.feasibleIncomeEok,90);
});

test('yield, GDP and market charts retain their source tables without a duplicate issuer group panel', () => {
  const html=renderRateResponseReport(D);
  const figures=[...html.matchAll(/<figure class="rr-data-figure" id="([^"]+)">([\s\S]*?)<\/figure>/g)];
  assert.deepEqual(figures.map(m=>m[1]),['rr-market-curve','rr-gdp-growth','rr-market-balance']);
  for (const [,id,body] of figures) {
    assert.match(body,/<figcaption>.*?<h3>/s,id);
    assert.match(body,/<details class="rr-figure-detail"><summary>.*?<table/s,id);
  }
  assert.match(figures[0][2],/\+51\.6bp[\s\S]*\+42\.4bp[\s\S]*−10\.5bp/);
  assert.ok(figures[0][2].includes('<td>3.660%</td><td>3.658%</td><td>3.555%</td><td>3.598%</td><td>3.642%</td><td>−10.5bp</td>'));
  assert.doesNotMatch(figures[0][2],/11월 13일|11월 말/);
  assert.match(figures[1][2],/29\.7%.*전기비 3\.9%/);
  assert.match(figures[2][2],/61\.33조 원[\s\S]*89\.0조 원/);
  assert.doesNotMatch(html,/rr-issuer-growth|rr-issuer-row|증권사 그룹별 발행어음 순증|그룹별 기초 잔액/);
});

test('STEP 02 keeps the annual real GDP forecast separate from nominal quarterly observations', () => {
  const report=renderRateResponseReport(D);
  const panel=report.split('id="rr-gdp-growth"')[1].split('</figure>')[0];
  const chart=panel.split('id="rr-gdp-svg"')[1].split('</svg>')[0];
  assert.equal((chart.match(/<rect /g)||[]).length,8);
  assert.doesNotMatch(chart,/2027년|4\.1%|실질 GDP/);
  assert.match(panel,/명목 GDP 성장률[\s\S]*전년 동기보다 <b>29\.7%/);
  const forecast=panel.split('<aside class="rr-gdp-outlook"')[1].split('</aside>')[0];
  assert.match(forecast,/한국은행 경제전망[\s\S]*2027년 실질 GDP 성장률[\s\S]*<strong>4\.1%<\/strong>[\s\S]*연간 · 전년 대비/);
  assert.match(forecast,/bok\.or\.kr\/portal\/bbs\/P0002359\/view\.do\?nttId=11067100&amp;menuNo=200066.*2026\.11\.26/);
  assert.match(panel,/실질 전기비[\s\S]*<td>\+1\.1%<\/td>/);
  const updated = structuredClone(D);
  updated.rateResponseEvidence.gdp.outlook.realGrowthPct = 3.8;
  assert.match(renderRateResponseReport(updated),/rr-gdp-outlook[\s\S]*<strong>3\.8%<\/strong>/);
});

test('STEP 02 connects growth to repricing, STEP 04 goes directly from corporate lending to the P5 loan', () => {
  const report=renderRateResponseReport(D);
  const step2=report.slice(report.indexOf('id="rr-gdp-growth"'),report.indexOf('id="rr-funding-backtest"'));
  assert.doesNotMatch(step2,/둔화|낮아졌습니다|성장 속도|올해보다 낮아져도/);
  assert.match(step2,/반도체 수출[\s\S]*성과급과 배당[\s\S]*기준금리 \+30bp[\s\S]*3\.55% → 4\.05%[\s\S]*NIM −50bp[\s\S]*1,250억 원/);
  assert.ok(report.includes('id="rr-growth-fund-loan"'));
  assert.doesNotMatch(report,/rr-bank-gap|저축성수신금리|은행 금리차|11066953/);
});

test('STEP 03 discloses nine comparable balances with 2026 entrants first and IMA kept separate', () => {
  const report=renderRateResponseReport(D);
  const step=report.split('id="rr-sec-2"')[1].split('id="rr-sec-3"')[0];
  assert.match(step,/66\.3%[\s\S]*사업자 확대가 만드는 추가 조달 압력[\s\S]*17\.74조 원/);
  assert.doesNotMatch(step,/rr-chart-pair/);
  const panel=step.split('id="rr-market-balance"')[1].split('</figure>')[0];
  const details=panel.slice(panel.indexOf('<details'));
  assert.doesNotMatch(details,/<th scope="row">202[1-5]년|연도 표시는 연말/);
  assert.match(details,/2026년 9월 말[\s\S]*2027년 말[\s\S]*20261116001244[^>]*>삼성증권.*0\.24.*4\.00.*\+3\.76[\s\S]*20261116001503[^>]*>메리츠증권.*0\.00.*4\.00.*\+4\.00/);
  assert.match(details,/2026년 인가 2사.*0\.24.*8\.00.*\+7\.76/);
  assert.match(details,/9사 합계.*57\.24.*84\.00.*\+26\.76[\s\S]*10월 판매 개시 전[\s\S]*IMA 잔액.*4\.09조 원.*5\.00조 원/);
  const rows=[...details.matchAll(/<tr data-issuer="(\w+)">(.+?)<\/tr>/g)];
  assert.equal(rows.length,9);
  for (const firm of D.promNoteDart202609) {
    const row=rows.find(r=>r[1]===firm.key)[2];
    assert.ok(row.includes('rcpNo='+firm.rceptNo));
    const forecast=D.ib9FirmsCuriosityChain.find(r=>r.key===firm.key).est27ModelNoteTril;
    assert.ok(row.includes('<td>'+firm.promNoteTril.toFixed(2)+'</td><td>'+forecast.toFixed(2)+'</td>'));
  }
});

const loanStep = data => renderRateResponseReport(data).split('id="rr-sec-3"')[1].split('id="rr-sec-4"')[0];
const plain = markup => markup.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('STEP 04 uses the same four institutions from 2019 year-end and does not double-count SOHO', () => {
  const source = D.rateResponseEvidence.majorBankLoans;
  assert.deepEqual(source.banks.map(b => b.name),['국민은행','신한은행','하나은행','우리은행']);
  assert.equal(new Set(source.banks.map(b => b.financeCd)).size,4);
  const months = ['201912', ...Array.from({length:6},(_,i)=>[2020+i+'06',2020+i+'12']).flat(), '202606'];
  for (const b of source.banks) {
    assert.deepEqual(b.balances.map(r => r.month),months);
    for (const r of b.balances) {
      assert.equal(r.krwTotal, r.household + r.business + r.other);
      assert.ok(r.mortgage <= r.household && r.large + r.soho <= r.business);
    }
  }
  const {prior,half,june,byBank,series} = majorBankLending(source);
  assert.equal(june.total,1342306744000000);
  assert.equal(june.krwTotal,1359116723000000);
  assert.deepEqual([june.household,june.soho,june.corporate],[626404072000000,266590819000000,449311853000000]);
  assert.deepEqual([prior.household,prior.soho,prior.corporate,prior.total],[12163963000000,-3485757000000,9627384000000,18305590000000]);
  assert.deepEqual([half.household,half.soho,half.corporate,half.total],[4533510000000,258078000000,25448618000000,30240206000000]);
  assert.equal(byBank.filter(b=>b.half.household<b.prior.household && b.half.corporate>b.prior.corporate).length,4);
  assert.deepEqual(series.half.map(([year])=>year),['2020','2021','2022','2023','2024','2025','2026']);
  assert.equal(series.annual.length,6);
  assert.equal(series.stock.at(-1)[0],'2026.06');
  for(const [,r] of Object.values(series).flat()){
    assert.equal(r.household + r.soho + r.corporate, r.total);
    assert.equal(r.total + r.other, r.krwTotal);
    assert.equal(r.corporate + r.soho, r.business);
  }
  const mod=structuredClone(source);
  mod.banks[0].balances.at(-1).soho+=1e12;
  const moved=majorBankLending(mod);
  assert.equal(moved.june.corporate,june.corporate-1e12);
  assert.equal(moved.half.soho,half.soho+1e12);
  assert.equal(moved.half.total,half.total);
  assert.deepEqual(moved.prior,prior);
});

test('STEP 04 shows comparable Jan–Jun changes, negative values, full years and a separate June stock', () => {
  const step=loanStep(D);
  const main=step.split('id="rr-loan-balances"')[0];
  assert.match(plain(main),/법인 비중 52\.6% → 84\.2%/);
  assert.ok(main.includes('data-loan-series="half" id="rr-major-half">'));
  for(const key of ['stock','annual']) assert.ok(main.includes(`data-loan-series="${key}" id="rr-major-${key}" hidden`));
  const raw=plain(main);
  assert.match(raw,/2020 \+14\.3 29\.6% \+12\.5 25\.9% \+21\.4 44\.4% \+34\.0 70\.4% \+48\.3/);
  assert.match(raw,/2023 −11\.5 −98\.4% −0\.4 −3\.6% \+23\.6 202\.0% \+23\.2 198\.4% \+11\.7/);
  assert.match(raw,/2025 \+12\.2 66\.4% −3\.5 −19\.0% \+9\.6 52\.6% \+6\.1 33\.6% \+18\.3/);
  assert.match(raw,/2026 \+4\.5 15\.0% \+0\.3 0\.9% \+25\.4 84\.2% \+25\.7 85\.0% \+30\.2/);
  assert.match(raw,/2020\.12 543\.8 53\.8% 229\.1 22\.7% 237\.1 23\.5% 466\.2 46\.2% 1,010\.0/);
  assert.match(raw,/2026\.06 626\.4 46\.7% 266\.6 19\.9% 449\.3 33\.5% 715\.9 53\.3% 1,342\.3/);
  assert.match(raw,/2026년 6월 말 세 항목 잔액 1,342\.3조 원 가계 46\.7% 626\.4조 원 소호 19\.9% 266\.6조 원 법인 33\.5% 449\.3조 원/);
  assert.match(raw,/법인 잔액 비중은 2020년 말 23\.5%에서 2026년 6월 말 33\.5%.*공공·기타 16\.8조 원.*1,359\.1조 원/);
  assert.match(raw,/주택담보대출 순증.*\+11\.8조.*\+0\.5조.*대기업대출 순증.*\+6\.1조.*\+16\.3조/);
  assert.match(raw,/소호와 법인을 합친 기업대출 순증은 25\.7조 원\(85\.0%\)/);
  assert.match(raw,/생산적 금융.*발행어음·IMA 사업자.*모험자본.*가산금리/);
  // 56.6% also occurs in the four banks' 2024 annual series. Exclude the broad-market trend by its label and pair.
  assert.doesNotMatch(raw,/3,892\.1|49\.9% → 56\.6%|78\.4%|−0\.00(?:\s|$)|NaN|undefined/);
  const positions=[...main.matchAll(/style="left:([\d.]+)%;width:([\d.]+)%"/g)];
  assert.equal(positions.length, 3*(7+6+7)+6);
  for(const [,x,w] of positions) assert.ok(+x>=0 && +w>=0 && +x + +w <=100.000001);
});

test('STEP 04 keeps the corporate lending impact closed independently of the bank and household charts', () => {
  const step = loanStep(D);
  const note = step.match(/<details class="rr-disclosure" id="rr-credit-impact">\s*<summary>대기업대출이 늘면 발행어음 운용에는 어떤 영향이 있을까\?<\/summary>([\s\S]*?)<\/details>/);
  assert.ok(note);
  assert.match(plain(note[1]), /주택담보대출 순증.*대기업대출 순증.*가산금리.*금융위 가계부채 관리.*생산적 금융과 모험자본/);
  assert.match(step.slice(0,note.index), /id="rr-major-breakdown"[\s\S]*<\/details>/);
  assert.ok(step.slice(note.index + note[0].length).includes('id="rr-household-lenders"'));
});

test('STEP 04 computes shares before rounding and counts business only once in all 20 rows', () => {
  const html = loanStep(D);
  const {series} = majorBankLending(D.rateResponseEvidence.majorBankLoans);
  for (const [key,periods] of Object.entries(series)) {
    const panel = html.split(`id="rr-major-${key}"`)[1].split('</table>')[0];
    assert.match(plain(panel), /가계 소호 법인 기업계 합계/);
    assert.ok(panel.includes(key==='stock' ? '잔액 비중' : '순증 기여도'));
    const rows = [...panel.matchAll(/<tr><th scope="row">(.+?)<\/th>([\s\S]*?)<\/tr>/g)];
    assert.equal(rows.length,periods.length);
    for (const [i,[date,r]] of periods.entries()) {
      const [,label,cells] = rows[i];
      assert.equal(label,date);
      const business = r.soho + r.corporate;
      const expected = [r.household,r.soho,r.corporate,business].map(n =>
        (n*100/(r.household+business)).toFixed(1).replace('-','−') + '%');
      assert.deepEqual([...cells.matchAll(/<small>(.*?)<\/small>/g)].map(m=>m[1]),expected);
    }
  }
  assert.match(html,/감소한 항목이 있으면 다른 항목은 100%를 넘을 수 있습니다/);
});

test('STEP 04 uses BOK household credit consistently and treats borrower migration as a hypothesis', () => {
  const lenders = data=>plain(loanStep(data).split('id="rr-household-lenders"')[1].split('</figure>')[0]);
  const base = lenders(D);
  assert.match(base,/예금은행 \+27\.6 \+13\.0 1,022\.9.*비은행예금취급기관 \+3\.9 \+11\.2 328\.6.*전 금융권 \+27\.3 \+38\.7 1,892\.1/);
  assert.match(base,/예금은행 2025년 \+10\.1 2026년 \+8\.1.*비은행예금취급기관 2025년 \+2\.0 2026년 −1\.0.*기타금융기관 등 2025년 −0\.1 2026년 −2\.4/);
  assert.match(base,/9월 말 전 금융권 가계대출은 1,896\.8조 원.*주택관련대출은 1,202\.3조 원.*상반기 \+11\.2조 원.*3분기 −1\.0조 원.*차주 이동 가능성.*같은 차주.*대조/);
  const changed = structuredClone(D);
  changed.rateResponseEvidence.loanMarket.banking.half.household+=2;
  assert.equal(lenders(changed),base);
  changed.rateResponseEvidence.householdByLender.balances.at(-1).depositBank+=1;
  assert.match(lenders(changed),/예금은행 2025년 \+10\.1 2026년 \+9\.1.*기타금융기관 등 2025년 −0\.1 2026년 −3\.4/);
});


test('STEP 04 compares equal half-years using the revised all-sector balances, not the bank sample', () => {
  const {loanMarket} = D.rateResponseEvidence;
  const step = loanStep(D);
  assert.match(step, /<details class="rr-disclosure rr-loan-balances" id="rr-loan-balances">/);
  const main = plain(step.split('id="rr-loan-growth"')[1].split('</figure>')[0]);
  assert.match(main, /2025년 상반기 합계 \+54\.5조 원 가계 \+27\.3 기업 \+27\.2/);
  assert.match(main, /2026년 상반기 합계 \+89\.2조 원 가계 \+38\.7 기업 \+50\.5/);
  assert.match(main, /49\.9% → 56\.6%/);
  assert.doesNotMatch(main, /78\.4%|12곳|일반은행|법인 비중/);
  const bankTrends = plain(step.split('id="rr-bok-bank-lending"')[1].split('</table>')[0]);
  assert.match(bankTrends,/9월 말.*1,198\.9 1,441\.5 461\.6.*11월 말.*1,208\.6 1,463\.0 463\.5/);
  const balances = plain(step.split('id="rr-loan-balances"')[1].split('</figure>')[0]);
  assert.match(balances, /전 금융권 대출 잔액 보기.*3,892\.1조 원 가계대출 48\.6% 1,892\.1조 원/);
  assert.match(balances, /주택관련대출 1,192\.7조 원.*전세자금대출.*집단대출.*판매신용/);
  assert.match(balances, /기업대출 51\.4% 2,000\.0조 원.*별도 추정 749\.8조 원.*\+9\.2조 원.*가계부채DB/);
  assert.match(balances, /개인사업자를 포함하고 금융·보험업은 제외/);
  assert.doesNotMatch(balances, /1,250\.2|1,603\.2/);
  assert.match(step, /id="rr-loan-balances"[\s\S]*id="rr-loan-scope"[\s\S]*id="rr-growth-fund-loan"/);
  for (const url of Object.values(loanMarket.sources)) assert.ok(step.includes(url.replaceAll('&','&amp;')),url);
  const changed = structuredClone(D);
  changed.rateResponseEvidence.loanMarket.sohoEstimate['202606'] += 4;
  const shifted = plain(loanStep(changed));
  assert.match(shifted, /3,892\.1조 원.*2,000\.0조 원.*753\.8조 원.*\+13\.2조 원/);
  assert.ok(shifted.includes('49.9% → 56.6%'));
  changed.rateResponseEvidence.loanMarket.balances.at(-1).business += 10;
  assert.match(plain(loanStep(changed)), /3,902\.1조 원.*2026년 상반기 합계 \+99\.2조 원.*기업 \+60\.5/);
});

test('STEP 04 preserves the FISIS series and separates bank-only corporate shares from business including SOHO', () => {
  const {bankLoans} = D.rateResponseEvidence;
  assert.equal(new Set(bankLoans.banks).size,12);
  assert.deepEqual(bankLoans.balances.map(row => row.month),['202012','202112','202212','202312','202412','202512','202606']);
  for (const {household,soho,business,large} of bankLoans.balances) {
    assert.ok(household>0 && soho>0 && business-soho>=large && large>0);
  }
  const [dec,june] = bankLoans.balances.slice(-2);
  const total = row => row.household + row.business;
  const corp = row => row.business - row.soho;
  assert.equal(total(june),1603215256000000);
  assert.equal(total(june)-total(dec),41620435000000);
  assert.equal(corp(june)-corp(dec),32618092000000);
  const step = loanStep(D);
  const comparison = plain(step.split('id="rr-loan-scope"')[1].split('</details>')[0]);
  assert.ok(step.includes(bankLoans.url) && step.includes('SA047'));
  assert.match(comparison,/은행권 1,189\.4 1,413\.4 2,602\.8.*시중·지방은행 12곳 735\.5 867\.7 1,603\.2/);
  assert.match(comparison,/은행권 \+15\.7 \+49\.5 \+65\.2 75\.9%.*12곳 \+8\.7 \+33\.0 \+41\.6 79\.2%/);
  assert.match(comparison,/은행권 1,189\.4 460\.9 952\.5.*12곳 735\.5 314\.9 552\.8/);
  assert.match(comparison,/은행권 \+15\.7 \+2\.6 \+46\.9 71\.9%.*12곳 \+8\.7 \+0\.3 \+32\.6 78\.4%/);
  assert.match(step,/2025년<\/th>.*?\+53\.1조/);
  const changed = structuredClone(D);
  changed.rateResponseEvidence.bankLoans.balances.at(-1).soho += 1e12;
  const shifted = loanStep(changed);
  assert.equal(shifted.split('id="rr-loan-scope"')[0],step.split('id="rr-loan-scope"')[0]);
  assert.match(shifted,/\+41\.6조.*?\+8\.7조.*?\+1\.3조.*?\+31\.6조/);
  assert.match(plain(shifted),/12곳 735\.5 315\.9 551\.8/);
});

test('loan links and X-Ray distinguish financial liabilities from household lending for the matching quarter', () => {
  const target = 'href="?view=loan-balances#rate-response" data-loan-jump';
  assert.ok(renderDetail('sources',D).includes(target));
  assert.ok(renderDetail('sources',D).includes('href="?view=loan-growth#rate-response" data-loan-jump'));
  const page = renderHouseholdWealthPage(D);
  assert.ok(page.includes(target));
  assert.match(plain(page), /자금순환 금융부채 2,495\.1조 원.*전 금융권 가계대출 1,892\.1조 원/);
  for (const key of ['kpi:hw-kr-fin','hw-q:2026.Q2']) {
    const spec = resolveXraySpec(key,D);
    assert.match(JSON.stringify(spec.rows),/전 금융권 가계대출.*1,892\.1조 원/);
    assert.doesNotMatch(spec.formula,/1,892\.1/);
  }
  assert.doesNotMatch(JSON.stringify(resolveXraySpec('hw-q:2026.Q1',D).rows),/전 금융권 가계대출/);
});


test('STEP 05 compares two actual 3-year Treasury yields and separates market moves from book returns', () => {
  const section = data => renderRateResponseReport(data).split('id="rr-sec-4"')[1].split('id="rr-sec-5"')[0];
  const step=section(D);
  assert.equal((step.match(/<figure>/g)||[]).length,2);
  const diagram=step.split('id="rr-reinvestment-path"')[1].split('</svg>')[0];
  assert.match(diagram,/role="img" aria-labelledby="rr-reinvestment-title rr-reinvestment-desc"/);
  assert.match(diagram,/국고채 3년물.*\+62bp[\s\S]*2026\.01\.02 연 2\.935%, 2026\.12\.11 연 3\.555%/);
  assert.match(diagram,/\+62bp<\/text>[\s\S]*2\.935%<\/text>[\s\S]*3\.555%<\/text>/);
  assert.match(step,/평균 운용금리를 높인다[\s\S]*매입이 비교적 쉬운 시장성 채권[\s\S]*시장성 채권 매입[\s\S]*만기 여신.*기존 평균.*수익률이 높아야 합니다/);
  assert.doesNotMatch(step,/여신 60|기존 여신 100|4\.50%|3\.80%|\+45bp|가상 포트폴리오/);
  const {first,latest} = D.rateResponseEvidence.ktb3y;
  assert.ok(step.includes(first.url) && step.includes(latest.url));
  const changed=structuredClone(D);
  changed.rateResponseEvidence.ktb3y.latest.yieldPct=2.835;
  assert.match(section(changed),/−10bp<\/text>[\s\S]*2\.835%<\/text>/);
  changed.rateResponseEvidence.ktb3y.latest.yieldPct=first.yieldPct;
  assert.match(section(changed),/>0bp<\/text>/);
});


test('STEP 05 distinguishes ordinary refinancing from running a competing promotion', () => {
  const report=renderRateResponseReport(D);
  const step=report.split('id="rr-sec-4"')[1].split('id="rr-sec-5"')[0];
  assert.match(step,/같은 만기의 발행어음 금리[\s\S]*개념도/);
  const graph=step.split('id="rr-promo-path"')[1].split('</svg>')[0];
  assert.match(graph,/role="img" aria-labelledby="rr-promo-path-title rr-promo-path-desc"/);
  assert.match(graph,/특판 전[\s\S]*특판 기간[\s\S]*종료 후/);
  assert.match(graph,/타사 특판금리[\s\S]*특판 가산금리[\s\S]*당사 일반금리 유지/);
  assert.match(step,/만기 도래분.*일반금리 차환[\s\S]*추가 모집.*특판 미참여/);
  assert.match(step,/재예치가 줄 수 있습니다/);
  assert.match(step,/24\.47조 원.*27\.10조 원.*90\.3%/);
  assert.equal((step.match(/<details class="rr-disclosure">/g)||[]).length,2);
  assert.doesNotMatch(step,/③은 잔액이 같아도|다음 단계에서는 먼저 조달비|class="rr-emphasis"/);
  assert.match(step,/href="#venture-plan"/);
  assert.doesNotMatch(step,/\b(?:NaN|undefined|Infinity)\b/);
});


test('STEP 06 distinguishes estimated demand, the overlapping short bucket and the adjustable scenario', () => {
  const mix = d => renderRateResponseReport(d).split('id="rr-sec-5"')[1].split('id="rr-kis-terms"')[0];
  assert.ok(!mix({...D,shortYieldCurveAndMaturity:null}).includes('rr-note-mix'));
  const [intro,expanded] = mix(D).split('<details class="rr-disclosure" id="rr-mix-detail">');
  assert.match(plain(intro),/업권 잔액 기준 · 만기 통계 2026년 3월 말 수시물 추정 비중 45~50% 3개월 이하 · 수시물 포함 63\.4% 수시물 비중 확대 가정 50% → 60% \(\+10%p\)/);
  assert.doesNotMatch(intro,/하나증권|신한투자증권|29\.25조 원|CMA 잔액/);
  const m = D.shortYieldCurveAndMaturity.maturityBuckets26Q1;
  const total = m.buckets.reduce((sum,b)=>sum+b.amountEok,0);
  assert.equal(total,m.totalEok);
  const short = m.buckets.slice(0,2).reduce((sum,b)=>sum+b.amountEok,0);
  assert.equal(+(100*short/total).toFixed(1),m.under3mSharePct);
  assert.match(plain(expanded),/29\.25조 원 53\.7% .*5\.25조 원 9\.6% .*9\.07조 원 16\.7% .*10\.86조 원 20\.0% 합계 54\.43조 원 100%/);
  assert.match(plain(expanded),/34\.50조 원.*CMA 잔액\(21\.0~24\.5조 원\).*출시 초기 사례.*하나증권 약 10%.*신한투자증권 약 50%/);
  assert.ok(expanded.includes('href="?q=guide-yield-curve-short-funding#questions"'));
  const copy = structuredClone(D);
  Object.assign(copy.shortYieldCurveAndMaturity.maturityBuckets26Q1,{
    estimatedDemandShareRangePct:[44,50],under3mSharePct:62.8,cmaNoteBalanceRangeTril:[21,24.2]
  });
  assert.match(plain(mix(copy)),/44~50% .*62\.8% .*50% → 60% .*21\.0~24\.2조 원/);
});

function quarterlyPanel(data) {
  const html = renderRateResponseReport(data);
  return html.split('id="rr-quarterly-funding" open>')[1]?.split('id="rr-market-compare"')[0];
}
function quarterCells(panel, kind) {
  const body = panel.split(`class="rr-quarter-table rr-quarter-${kind}"`)[1].split('</table>')[0];
  return [...body.matchAll(/<td data-period="(\d{4}Q[1-4])">([^<]+)/g)].map(m=>[m[1],m[2]]);
}

test('STEP 06 opens three years of KIS demand shares and daily one-year funding by default', () => {
  const report = renderRateResponseReport(D);
  const step = report.split('id="rr-sec-5"')[1].split('id="rr-sec-6"')[0];
  assert.match(step,/id="rr-term-caption"[\s\S]*<details [^>]*id="rr-quarterly-funding" open>/);
  assert.equal(report.split('id="rr-quarterly-funding"').length,2);
  const [main] = quarterlyPanel(D).split('<details');
  assert.match(main,/<summary>당사 분기별 수시물 비중과 1년물 일평균 신규 조달액 · 2024~2026년<\/summary>/);
  const periods = ['2024','2025','2026'].flatMap(y=>[1,2,3,4].map(q=>y+'Q'+q));
  const share=[67,66,66,60,60,56,53,51,56,56,50,46];
  const funding=[125,130,200,170,182,187,324,341,133,271,604,626];
  assert.deepEqual(quarterCells(main,'share'), periods.map((p,i)=>[p,share[i]+'%']));
  assert.deepEqual(quarterCells(main,'new'), periods.map((p,i)=>[p,String(funding[i])]));
  assert.equal(main.match(/<sup aria-label="잠정">/g)?.length,2);
  assert.deepEqual(D.rateResponseEvidence.kisQuarterlyFunding.filter(r=>r.provisional).map(r=>r.quarter),['2026Q4']);
  assert.match(plain(main),/2026년 1분기 대비 4분기 수시물 비중 −10%p 1년물 일평균 \+493억 원.*2026년 4분기는 잠정.*47%.*11월 말.*12월 10일/);
  assert.doesNotMatch(main,/전체 수신 평잔|rr-quarter-ratio|0\.266%|238,733|NaN|undefined|Infinity/);
  assert.match(plain(step),/50% → 60%/);
});

test('The nested balance comparison starts closed and divides daily amounts by matching quarterly balances', () => {
  const panel=quarterlyPanel(D);
  const detail=panel.match(/<details class="rr-disclosure rr-funding-detail" id="rr-quarterly-ratio">([\s\S]*?)<\/details>/)?.[1];
  assert.match(detail,/^\s*<summary>전체 수신 평잔 대비 1년물 일평균 신규 조달 비율 보기<\/summary>/);
  assert.match(plain(detail),/1조 원당.*2025년 3분기 18\.4억 원.*2026년 3분기 26\.6억 원.*수신 평잔 \+29\.0%.*신규 조달액 \+86\.4%/);
  const balances=[148198,148655,151509,165946,169628,173906,176270,193347,208682,212537,227457,238733];
  const expected=['0.084','0.087','0.132','0.102','0.107','0.108','0.184','0.176','0.064','0.128','0.266','0.262'];
  const rows=D.rateResponseEvidence.kisQuarterlyFunding;
  assert.deepEqual(quarterCells(detail,'balance'), rows.map(({quarter},i)=>[quarter,balances[i].toLocaleString('ko-KR')]));
  assert.deepEqual(quarterCells(detail,'ratio'),rows.map(({quarter},i)=>[quarter,expected[i]+'%']));
  const changed=structuredClone(D);
  const altered=changed.rateResponseEvidence.kisQuarterlyFunding;
  altered.find(r=>r.quarter==='2026Q3').avgBalanceEok=200000;
  altered.find(r=>r.quarter==='2024Q1').avgBalanceEok=0;
  const dynamic=quarterlyPanel(changed);
  assert.match(dynamic,/0\.302%/);
  assert.match(dynamic,/30\.2억 원/);
  assert.doesNotMatch(dynamic,/NaN|undefined|Infinity/);
});

test('Quarterly history reads the company series without affecting the funding scenario', () => {
  const original = renderRateResponseReport(D);
  const copy = structuredClone(D);
  const latest = copy.rateResponseEvidence.kisQuarterlyFunding.find(r=>r.quarter==='2026Q4');
  latest.dailyNew1yEok=628;
  latest.demandSharePct=45;
  const modified = renderRateResponseReport(copy);
  assert.match(plain(modified),/2026년 1분기 대비 4분기 수시물 비중 −11%p 1년물 일평균 \+495억 원/);
  delete copy.rateResponseEvidence.kisQuarterlyFunding;
  const missing = renderRateResponseReport(copy);
  assert.doesNotMatch(missing,/id="rr-quarterly-funding"/);
  for (const report of [modified,missing]) {
    assert.equal(report.split('id="rr-sec-6"')[1],original.split('id="rr-sec-6"')[1]);
  }
});

test('STEP 06 shows the current KIS tenor curve and a net one-year conversion example', () => {
  const report=renderRateResponseReport(D);
  const step=report.slice(report.indexOf('id="rr-sec-5"'),report.indexOf('id="rr-sec-6"'));
  assert.doesNotMatch(step,/rr-reprice|2\.85% →|4\.05% →|120bp →/);
  assert.match(step,/1년물보다 105bp[\s\S]*2026\.12\.02[\s\S]*id="rr-kis-yield-curve"/);
  const curve=step.split('id="rr-kis-yield-curve"')[1].split('</figure>')[0];
  assert.deepEqual([...curve.matchAll(/<text [^>]+>([\d.]+%)<\/text>/g)].map(m=>m[1]),['3.10%','3.10%','3.60%','3.95%','4.15%']);
  for(const label of ['수시','7~90일','91~180일','181~270일','271~365일','9개월~1년']) assert.ok(curve.includes(label));
  assert.match(step,/1년물 2\.50조 원.*연 \+162\.5억 원[\s\S]*전체 조달금리 10\.5bp 하락.*이자 절감 262\.5억 원 − 현금 보유 기회비용 100억 원/);
  assert.match(step,/<details class="rr-disclosure" id="rr-term-comparison">[\s\S]*선발 4사 · 업권 만기 가중[\s\S]*rr-term-rows/);
  assert.equal((step.match(/data-rr-term=/g)||[]).length,5);
});

function peerReport(d=D) {
  const html=renderRateResponseReport(d);
  const step=html.slice(html.indexOf('id="rr-sec-5"'),html.indexOf('id="rr-sec-6"'));
  assert.ok(step.indexOf('id="rr-term-caption"')<step.indexOf('id="rr-peer-rates"'));
  assert.ok(step.indexOf('id="rr-peer-rates"')<step.indexOf('id="rr-term-comparison"'));
  return step.slice(step.indexOf('<details class="rr-disclosure rr-peers"'),step.indexOf('id="rr-term-comparison"'));
}

test('STEP 06 compares nine regular retail schedules by exact tenor and keeps unsupported days blank',()=>{
  const html=peerReport();
  assert.match(html,/^<details class="rr-disclosure rr-peers" id="rr-peer-rates">/);
  assert.match(html,/세전 연율 · 특판 및 적립식 제외/);
  const matrix={
    kis:     [3.10,3.10,3.10,3.60,3.95,4.15,105],
    kb:      [2.85,2.85,3.15,3.80,4.00,4.00,115],
    mirae:   [2.95,null,2.95,3.40,3.90,4.10,115],
    nh:      [3.05,3.05,3.05,3.40,3.80,4.20,115],
    kiwoom:  [3.15,3.15,3.20,3.60,4.05,4.20,105],
    hana:    [3.10,null,3.10,3.45,3.85,4.20,110],
    shinhan: [3.15,null,3.15,3.50,3.70,4.15,100],
    samsung: [2.85,2.90,2.90,3.45,3.90,4.10,125],
    meritz:  [2.75,null,2.80,3.40,3.70,4.00,125]
  };
  const rows=[...html.matchAll(/<tbody data-peer="(\w+)">([\s\S]*?)<\/tbody>/g)];
  assert.deepEqual(rows.map(r=>r[1]),Object.keys(matrix));
  for(const [,key,body] of rows){
    const [summary,detail]=body.split('</tr>');
    const cells=[...summary.matchAll(/<td data-label="[^"]+">([\s\S]*?)<\/td>/g)];
    assert.equal(cells.length,6);
    cells.forEach(([,cell],i)=>{
      const expected=matrix[key][i];
      if(expected===null) return assert.match(cell,/해당 약정 없음">—/);
      assert.ok(cell.includes('>'+expected.toFixed(2)+'%</span>'),key);
      const diff=Math.round((expected-matrix.kis[i])*100);
      assert.ok(cell.includes('>'+(diff>0?'+':diff<0?'−':'')+Math.abs(diff)+'bp</span>'),key);
    });
    assert.ok(summary.includes('<b>'+matrix[key][6]+'bp</b>'));
    assert.ok(summary.includes('aria-controls="rr-quote-'+key+'"'));
    assert.ok(detail.includes('id="rr-quote-'+key+'" hidden'));
    assert.match(detail,/<a href="https:\/\/.+?" target="_blank" rel="noopener noreferrer">/);
  }
  assert.doesNotMatch(html,/data-rr-term=|data-rr-reset|NaN|undefined|Infinity/);
});

test('Rate evidence retains date exceptions and same-day-count KB comparisons even if 365-day KIS changes',()=>{
  const html=peerReport();
  assert.match(html,/data-peer="nh"[\s\S]*?3\.05%<\/span>[\s\S]*?<small>CMA<\/small>/);
  assert.match(html,/data-peer="kiwoom"[\s\S]*?12\.04 기준[\s\S]*?11\.29 기준/);
  assert.match(html,/data-peer="meritz"[\s\S]*?10\.27 기준[\s\S]*?10\.27 기준/);
  assert.ok(html.includes('2026.12.12 자료 확인'));
  assert.equal((html.match(/class="rr-quote-older"/g)||[]).length,5);
  const copy=structuredClone(D);
  for (const firm of copy.rateResponseEvidence.peerRetail.firms){
    assert.ok(firm.sources.length>0);
    let end=0;
    for(const t of firm.terms){
      assert.ok(t.fromDay>end && t.toDay>=t.fromDay && t.ratePct>0);
      assert.ok((t.asOf??firm.asOf)<=copy.rateResponseEvidence.peerRetail.checkedOn);
      end=t.toDay;
    }
    assert.equal(end,firm.yearDays);
  }
  copy.rateResponseEvidence.kisRetail.terms.splice(-1,1,
    {days:'271~364일', ratePct:4.25}, {days:'365~365일', ratePct:4.10});
  const changed=peerReport(copy);
  const kb=changed.split('data-peer="kb"')[1].split('</tbody>')[0];
  assert.match(kb,/−25bp<\/span><small>360일/);
  assert.match(changed.split('data-peer="nh"')[1].split('</tbody>')[0],/data-label="1년">[\s\S]*?\+10bp/);
  delete copy.rateResponseEvidence.peerRetail;
  assert.ok(!renderRateResponseReport(copy).includes('id="rr-peer-rates"'));
});

test('STEP 07 separates the 47% actual mix and FX holdings from the unchanged 50% to 60% scenario', () => {
  const report = renderRateResponseReport(D);
  const step = report.split('id="rr-sec-6"')[1].split('id="rr-sec-7"')[0];
  assert.match(step,/<details class="rr-disclosure rr-funding-detail" id="rr-buffer-rules" open>\s*<summary>수시물 10%와 원화 7%의 근거 · 법정 유동성 기준<\/summary>[\s\S]*id="rr-liquidity-basis"/);
  const position = plain(step.split('id="rr-buffer-snapshot"')[1].split('</figure>')[0]);
  assert.match(position,/11월 말과 12월 10일 모두 47%.*25조 원.*11\.75조 원/);
  assert.match(position,/1조 1,750억 원.*원화 최소 7% 8,225억 원.*외화자산 최대 3%p 3,525억 원/);
  assert.match(position,/2026\.12\.10 외화예금 136억 원 외화국채 11,157억 원 합계 11,293억 원/);
  assert.match(position,/원화 입금 전에는 당일 지급재원에서 제외/);
  assert.doesNotMatch(position,/4,500억 원|60%|50%/);
  assert.match(step, /id="rr-buffer-snapshot"[\s\S]*id="rr-liquidity-basis"[\s\S]*50%에서 시작[\s\S]*id="rr-fx-amount">4,500억 원/);
  assert.match(plain(report.split('id="rr-sec-8"')[1]),/당사 수시물과 외화자산.*47%.*일간 수신 변동.*335건.*112일.*정규분포 가정치/);
});

test('STEP 08 retains signs and separate ranks for absolute changes and decrease-only data', () => {
  const step = renderRateResponseReport(D).split('id="rr-sec-7"')[1].split('id="rr-sec-8"')[0];
  const table = step.split('id="rr-daily-detail"')[1].split('</details>')[0];
  assert.match(plain(table),/변동 절댓값 \(335건\) 감소일 증감액 \(112일\)/);
  const rows = [...table.matchAll(/<tr><th scope="row">(.+?)<\/th><td>(.+?)<\/td><td>(.+?)<\/td><\/tr>/g)];
  assert.deepEqual(rows.map(row=>row.slice(1)),[
    ['평균','2,764','−4,002'], ['정규분포 95%','10,509','+4,981'], ['정규분포 99%','13,718','+8,703'],
    ['최대','25,264','−23,751'], ['3번째','23,544','−20,307'], ['10번째','17,841','−11,656'], ['15번째','12,706','−10,447']
  ]);
  assert.match(table,/감소일의 95%·99% 추정치.*양수.*사용하지 않았습니다/);
  assert.match(step,/<details class="rr-disclosure" id="rr-daily-detail">/);
  assert.match(step,/<details class="rr-disclosure rr-funding-detail" id="rr-stress">/);
  assert.match(plain(step.split('id="rr-daily-detail"')[1].split('</details>')[1]),/335건.*2,764억 원.*99%.*1조 3,718억 원.*10번째.*1조 7,841억 원.*공모주 청약/);
});

test('STEP 08 shows decreases on a single scale and keeps the assumed 8% stress scenario separate', () => {
  const step = renderRateResponseReport(D).split('id="rr-sec-7"')[1].split('id="rr-sec-8"')[0];
  const [intro,stress] = step.split('id="rr-stress"');
  const main = plain(intro.split('id="rr-daily-detail"')[0]);
  assert.match(main,/최대 2조 3,751억 원.*감소일 112일.*수시물의 10% · 1조 1,750억 원/);
  assert.match(main,/평균 4,002억 원 10번째 1조 1,656억 원 3번째 2조 307억 원 최대 2조 3,751억 원/);
  assert.match(main,/25조 원 가정 × 수시물 47% = 11\.75조 원 × 10% = 약 1\.2조 원/);
  assert.match(main,/94억 원.*최소 103일.*약 2배/);
  assert.doesNotMatch(main,/8%|25,264|4,500억 원/);
  const guide = +intro.match(/--rr-threshold:([\d.]+)%/)[1];
  const bars = [...intro.matchAll(/class="rr-daily-track" aria-hidden="true"><i style="width:([\d.]+)%/g)].map(m=>+m[1]);
  assert.deepEqual([guide,...bars].map(n=>Math.round(23751*n/100)),[11750,4002,11656,20307,23751]);
  assert.match(plain(stress),/기본 순유출률 8%.*당사 실측치나 내부 한도를 뜻하지 않습니다/);
  const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  assert.match(app,/\['daily-outflow','#rr-sec-7'\]/);
  assert.match(app,/\?view=daily-outflow#rate-response/);
});

test('STEP 07 compares cash on a shared scale before and after both decisions', () => {
  const html = renderSimSummaryHtml(computeRateResponseSim());
  const chart = html.split('id="rr-cash-bridge"')[1].split('</figure>')[0];
  const bars = [...chart.matchAll(/class="rr-bridge-track"[^>]*>\s*<i style="width:([\d.]+)%"><\/i><i style="width:([\d.]+)%"/g)];
  assert.deepEqual(bars.map(row=>row.slice(1).map(n=>Math.round(n*150))),[[12500,0],[15000,0],[10500,4500]]);
  assert.match(plain(chart),/50% · 12\.50조 원 12,500억 원.*60% · 15\.00조 원 15,000억 원.*60% · 15\.00조 원 10,500억 원/);
  assert.match(plain(chart),/② → ③.*15,000억 원 − 10,500억 원 4,500억 원.*① → ③.*2,500억 원.*처음보다 2,000억 원 적습니다/);
  assert.match(plain(chart),/수시물 15\.00조 원 × 3% = 4,500억 원.*10%에서 7%/);
  assert.match(plain(html),/기존 수시물 12\.50조 원 × 3% 3,750억 원 연 150억 원.*늘린 수시물 2\.50조 원 × 3% 750억 원 연 30억 원/);
  const result=plain(html.split('class="rr-year-effects"')[1].split('</section>')[0]);
  assert.match(result,/조달이자 절감 \+207\.6억 원.*8\.3bp.*전환액 2\.50조 원 × 금리 차 83\.03bp/);
  assert.match(result,/추가 현금 보유 기회비용 −100억 원.*수시물 증가분 2\.50조 원의 10%.*추가 현금 2,500억 원 × 연 4\.00%p/);
  assert.match(result,/외화국채 인정 후 운용수익 \+180억 원.*운용할 원화 4,500억 원 × 연 4\.00%p/);
  assert.match(result,/207\.6억 원 − 100억 원 \+ 180억 원 \+287\.6억 원/);
  assert.doesNotMatch(html,/362\.6억 원|182\.6억 원|현금 보유비용 25억 원|100bp/);
  assert.doesNotMatch(html,/재투자 원금|수시물 전환 손익/);
});

test('STEP 07 handles unchanged, higher and lower cash needs and zero or negative effects', () => {
  const render = overrides => renderSimSummaryHtml(computeRateResponseSim(overrides),D.rateResponseEvidence.kisRetail);
  const flat = render({targetDemandPct:50,fxCapPct:0});
  assert.match(plain(flat),/최종 원화 필요액은 처음과 같습니다/);
  assert.match(flat,/id="rr-combined"[^>]*>0억 원/);
  const larger = render({targetDemandPct:80,fxCapPct:3});
  assert.match(plain(larger),/처음보다 1,500억 원 많습니다/);
  const partial = render({targetDemandPct:60,fxCapPct:1.5,fxPickupBp:200});
  assert.match(plain(partial),/15,000억 원 − 12,750억 원 2,250억 원.*처음보다 250억 원 많습니다.*45억 원/);
  const loss = render({selectedTerm:0,premiumBalanceTril:10,premiumBp:20});
  assert.match(loss,/id="rr-funding-net">−200억 원/);
  assert.match(loss,/id="rr-combined"[^>]*>−120억 원/);
  assert.match(loss,/− 우대이자 200억 원/);
  const annualBars=[...loss.matchAll(/--origin:([\d.]+)%">\s*<i style="left:([\d.]+)%;width:([\d.]+)%"/g)];
  assert.deepEqual(annualBars.map(m=>m.slice(1).map(n=>Math.round(n*3.8))),[[200,0,200],[200,100,100],[200,200,180]]);
  for(const html of [flat,larger,partial,loss,render({totalNoteTril:1,targetDemandPct:50,fxCapPct:3,fxPickupBp:0})]) {
    assert.doesNotMatch(html,/NaN|Infinity|undefined|width:-/);
    for (const [,p] of html.matchAll(/(?:width|left|--origin):([\d.]+)%/g)) assert.ok(+p>=0 && +p<=100);
  }
});

test('STEP 07 uses a shared return spread and separate interest, opportunity cost and redeployment bars', () => {
  const retail = D.rateResponseEvidence.kisRetail;
  const html = renderSimSummaryHtml(computeRateResponseSim(),retail);
  const bars = [...html.matchAll(/--origin:([\d.]+)%">\s*<i style="left:([\d.]+)%;width:([\d.]+)%"/g)];
  assert.equal(bars.length,3);
  const [[,origin,first],[,costOrigin,start,width],[,incomeOrigin,last]]=bars;
  assert.equal(origin,first);
  assert.equal(origin,costOrigin);
  assert.equal(origin,incomeOrigin);
  assert.equal(origin,last);
  assert.equal(+start,0);
  assert.equal(+width,+origin);
  for (const fxPickupBp of [0,100,200,400,600]) {
    const s=computeRateResponseSim({fxPickupBp});
    assert.equal(s.extraCashDragEok,2500*fxPickupBp/10000);
    assert.equal(s.fxAddonEok,4500*fxPickupBp/10000);
    assert.ok(Math.abs(s.combinedWeightedEok - (s.grossWeightedEok+2000*fxPickupBp/10000))<1e-9);
    assert.equal(transitionByTerm(s,retail)[3].net,262.5-s.extraCashDragEok);
  }
  const half=plain(renderSimSummaryHtml(computeRateResponseSim({fxPickupBp:200})));
  assert.match(half,/207\.6억 원 − 50억 원 \+ 90억 원 \+247\.6억 원/);
  const rate = renderRateResponseReport(D).split('id="rr-sec-5"')[1];
  assert.doesNotMatch(rate,/연 100bp|현금 보유비용 25억 원|연 1%로 가정|362\.6억 원/);
  assert.match(rate,/연 400bp/);
});

test('Treasury closes use a common daily series and agree across report and Q&A', () => {
  const { treasuryCurves: curves, ktb3y } = D.rateResponseEvidence;
  assert.deepEqual(curves.map(r=>r.observations), [61,62,1]);
  for (const r of curves) assert.equal(Math.round((r.y3-r.y1)*1000)/10, r.spreadBp);
  assert.equal(curves.at(-1).lastDate, D.meta.treasuryAsOf.replaceAll('-',''));
  assert.equal(ktb3y.latest.date, D.meta.treasuryAsOf);
  assert.equal(ktb3y.latest.yieldPct, curves.at(-1).y3);
  const chart = renderQaVisual('guide-2027-funding-outlook-bear-flattening',D);
  assert.match(chart,/\+51\.6bp[\s\S]*\+42\.4bp[\s\S]*12월 11일[\s\S]*−10\.5bp[\s\S]*is-negative/);
});

test('STEP 02 keeps the policy phase breakdown collapsed and independent of quarterly rows', () => {
  const html = renderRateResponseReport(D);
  const phase = html.match(/<details class="rr-disclosure" id="rr-phase-analysis">([\s\S]*?)<\/details>/)?.[1];
  assert.match(phase,/^\s*<summary>금리 결정에 따라 가산폭이 어떻게 달랐을까\?<\/summary>/);
  assert.match(phase,/rr-phase-bars[\s\S]*\+35\.7bp[\s\S]*\+31\.0bp[\s\S]*\+47\.4bp[\s\S]*\+24\.4bp/);
  assert.doesNotMatch(phase,/분기별 실측치/);
  assert.doesNotMatch(html.replace(phase,''),/rr-phase-bars/);
});

test('September filings reconcile capital, standalone leverage and firm-wide interest income', () => {
  const firms = D.promNoteDart202609;
  assert.equal(new Set(firms.map(f=>f.key)).size,9);
  const html = renderIbSynchronizedExplorer(D).split('id="ib-quarter"')[1].split('</section>')[0];
  for (const r of firms) {
    assert.ok(html.includes('rcpNo='+r.rceptNo));
    const ncr = (r.consolNetCapitalMil-r.consolRiskMil)/r.consolRequiredEquityMil*100;
    assert.ok(Math.abs(ncr-r.consolNcrPct)<.051);
    assert.ok(Object.values(firmQuarterMetrics(r)).every(Number.isFinite));
  }
  const kis = firmQuarterMetrics(firms.find(r=>r.key==='kis'));
  assert.equal(kis.interestEok.toFixed(1),'2513.2');
  assert.equal(kis.interest9MEok.toFixed(1),'7841.6');
  assert.equal(kis.coverage.toFixed(1),'167.2');
  const compare = renderDetail('kis-mirae',D);
  const rows = resolveXraySpec('kpi:kis-mirae-lev',D).rows.flat().join(' ');
  for (const label of ['9.19배','11.45배']) {
    assert.ok(compare.includes(label));
    assert.ok(rows.includes(label));
  }
  assert.match(rows,/6월 말 규제 레버리지/);
});

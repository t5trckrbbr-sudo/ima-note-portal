import {riskByline} from './risk-byline.js';
import { reportNavigation, bindReportNavigation } from './report-navigation.js';

// Linear storyline & slide-mode report for '#rate-response':
// "2027년 상반기 금리 환경에 따른 발행어음 대응"
// Connects macro rates (BOK 3.25%, 4Q nominal GDP), 2027 market expansion (61.33T -> 89.0T),
// four-bank lending trends and household borrowing by lender, 3 strategic options, and the 2-tier buffer plan.

const fmt = (n, d = 2) => Number(n).toLocaleString('ko-KR', {
  minimumFractionDigits: d,
  maximumFractionDigits: d
});

// 2026-11-13 선발 4사 고시금리와 2026.1Q 업권 만기 비중.
// 1~3개월 구간은 1·3개월 고시금리의 중간값을 사용한다.
const demandRatePct = 2.80;
const oneYearRatePct = 4.00;
const oneToThreeMonthRatePct = (2.85 + 3.15) / 2;
const weightedTermRatePct = (oneToThreeMonthRatePct * 9.6 + 3.55 * 16.7 + oneYearRatePct * 20.0)
  / (9.6 + 16.7 + 20.0);

export const RATE_RESPONSE_DEFAULTS = Object.freeze({
  totalNoteTril: 25,
  baseDemandPct: 50,
  targetDemandPct: 60,
  bufferTotalPct: 10,
  fxCapPct: 3,
  fxPickupBp: 400,
  haircutPct: 5,
  premiumBalanceTril: 10,
  premiumBp: 0,
  stressPct: 8,
  otherKrwEok: 0,
  safetyEok: 0
});

function inputNumber(value, fallback, min, max) {
  if (value === null || value === undefined || String(value).trim() === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

export function computeRateResponseSim(raw = {}) {
  const d = RATE_RESPONSE_DEFAULTS;
  const totalTril = inputNumber(raw.totalNoteTril, d.totalNoteTril, 1, 100);
  const targetDem = inputNumber(raw.targetDemandPct, d.targetDemandPct, d.baseDemandPct, 80);
  const fxCap = inputNumber(raw.fxCapPct, d.fxCapPct, 0, d.fxCapPct);
  const pickupBp = inputNumber(raw.fxPickupBp, d.fxPickupBp, 0, 600);
  const shiftedTril = totalTril * (targetDem - d.baseDemandPct) / 100;
  const targetDemandTril = totalTril * targetDem / 100;
  const premiumBalanceTril = Math.min(targetDemandTril, inputNumber(raw.premiumBalanceTril,d.premiumBalanceTril,0,totalTril));
  const premiumBp = inputNumber(raw.premiumBp,d.premiumBp,0,200);
  const premiumCostEok = premiumBalanceTril * premiumBp;
  const selectedTerm = Math.trunc(inputNumber(raw.selectedTerm,-1,-1,3));
  const stressPct = inputNumber(raw.stressPct,d.stressPct,0,100);
  const otherKrwEok = inputNumber(raw.otherKrwEok,d.otherKrwEok,0,1000000);
  const safetyEok = inputNumber(raw.safetyEok,d.safetyEok,0,1000000);
  const initialDemandTril = totalTril * d.baseDemandPct / 100;
  const initialKrwEok = initialDemandTril * d.bufferTotalPct * 100;
  const onePctEok = targetDemandTril * 100;
  const totalBufferEok = onePctEok * d.bufferTotalPct;
  const fxRecognizedEok = onePctEok * fxCap;
  const krwFloorEok = totalBufferEok - fxRecognizedEok;
  const fxMarketValueEok = fxRecognizedEok / (1 - d.haircutPct / 100);

  // 1조 원 × 1bp = 연 1억 원. 보유 국채를 인정받아 확보한 원화의 재투자 수익만 더한다.
  const grossWeightedEok = shiftedTril * (weightedTermRatePct - demandRatePct) * 100;
  const grossOneYrEok = shiftedTril * (oneYearRatePct - demandRatePct) * 100;
  // Cash set aside and cash released have the same opportunity cost.
  const addedBufferEok = shiftedTril * d.bufferTotalPct * 100;
  const extraCashDragEok = addedBufferEok * pickupBp / 10000;
  const fxAddonEok = fxRecognizedEok * pickupBp / 10000;
  const baseReleasedEok = initialDemandTril * fxCap * 100;
  const extraReleasedEok = shiftedTril * fxCap * 100;
  const baseFxEok = baseReleasedEok * pickupBp / 10000;
  const extraFxEok = extraReleasedEok * pickupBp / 10000;
  return {
    totalTril, targetDem, targetDemandTril, shiftedTril, fxCap, pickupBp,
    initialDemandTril, initialKrwEok, baseReleasedEok, extraReleasedEok, baseFxEok, extraFxEok, selectedTerm,
    premiumBalanceTril, premiumBp, premiumCostEok, stressPct, otherKrwEok, safetyEok,
    onePctEok, totalBufferEok, krwFloorEok, fxRecognizedEok, fxMarketValueEok,
    grossWeightedEok, grossOneYrEok, addedBufferEok, extraCashDragEok, fxAddonEok,
    weightedSavingBp: grossWeightedEok / totalTril,
    oneYearSavingBp: grossOneYrEok / totalTril,
    netShiftWeightedEok: grossWeightedEok - extraCashDragEok - premiumCostEok,
    netShiftOneYrEok: grossOneYrEok - extraCashDragEok - premiumCostEok,
    combinedWeightedEok: grossWeightedEok - extraCashDragEok - premiumCostEok + fxAddonEok,
    combinedOneYrEok: grossOneYrEok - extraCashDragEok - premiumCostEok + fxAddonEok
  };
}

// All balances used for annual interest are in trillion KRW. 1 trillion × 1 bp = 1억원.
export function transitionByTerm(s, retail) {
  return retail.terms.map(({ days, ratePct }) => {
    const gapBp = Math.round((ratePct - retail.demandPct) * 100);
    const gross = s.shiftedTril * gapBp;
    const afterCash = gross - s.extraCashDragEok;
    return {
      days, ratePct, gapBp, gross, afterCash,
      net: afterCash - s.premiumCostEok,
      breakEvenBp: s.premiumBalanceTril > 0 && afterCash > 0 ? afterCash / s.premiumBalanceTril : null
    };
  });
}

// Cash available until the first usable KRW proceeds. FX holdings never count as day-zero cash.
export function assessLiquidity(s, outflowPct = s.stressPct) {
  const d = RATE_RESPONSE_DEFAULTS;
  const dueEok = s.onePctEok * outflowPct;
  const requiredEok = Math.max(0, dueEok + s.safetyEok - s.otherKrwEok);
  const surplusEok = s.krwFloorEok + s.otherKrwEok - dueEok - s.safetyEok;
  const maxFxEok = Math.max(0, Math.min(d.fxCapPct * s.onePctEok, s.totalBufferEok - requiredEok));
  const usableFxEok = Math.min(s.fxRecognizedEok, maxFxEok);
  return {
    dueEok, surplusEok, maxFxEok, maxFxPct: maxFxEok / s.onePctEok,
    residualShortfallEok: Math.max(0, requiredEok - s.totalBufferEok),
    topUpEok: Math.max(0, -surplusEok), usableFxEok,
    feasibleIncomeEok: usableFxEok * s.pickupBp / 10000
  };
}

// Classify by changes on actual decision dates during each quarter. An unchanged
// quarter immediately after a rate move can still have a different quarterly average.
function policyQuarters(changes) {
  const result = new Map();
  const timeline = changes.map(([date, rate]) => [Date.parse(date), rate]);
  const day = 86400000;
  const end = new Date(timeline.at(-1)[0]);
  for (let year = new Date(timeline[0][0]).getUTCFullYear(); year <= end.getUTCFullYear(); year++) {
    for (let month = 3; month <= 12; month += 3) {
      const start = Date.UTC(year, month - 3, 1), stop = Date.UTC(year, month, 1);
      if (start <= timeline[0][0] || start > end.getTime()) continue;
      let i = timeline.findLastIndex(([at]) => at < start);
      const prior = timeline[i][1];
      let total = 0;
      for (let t = start; t < stop; t += day) {
        if (timeline[i + 1]?.[0] === t) i++;
        total += timeline[i][1];
      }
      const direction = Math.sign(timeline[i][1] - prior);
      result.set(String(year) + String(month).padStart(2, '0'), {
        policy: +(total * day / (stop - start)).toFixed(6),
        phase: ['인하', '동결', '인상'][direction + 1]
      });
    }
  }
  return result;
}

const referencePremiumBp = 30;
const policyRateAtReview = 3.25;
function medianSpread(rows) {
  const values = rows.map(r => r.spread).sort((a,b) => a-b);
  if (!values.length) return null;
  const k = Math.floor(values.length / 2);
  return (values[k] + values[Math.floor((values.length - 1) / 2)]) / 2;
}

export function backtestFundingRate(D) {
  const rows = [];
  const changes = D?.rateResponseEvidence?.policy?.changes;
  if (!changes?.length) return { rows };
  const rates = policyQuarters(changes);
  for (const q of D?.fundingRate10YrDataset2016_2026?.quarterlyFirmRates ?? []) {
    const rate = rates.get(q.baseMonth);
    const actual = q.notePct?.kis;
    if (!Number.isFinite(actual) || !rate) continue;
    const { policy, phase } = rate;
    const spread = (actual - policy) * 100;
    rows.push({ quarter: q.baseMonth, actual, policy, phase, estimate: policy + referencePremiumBp / 100, spread });
  }
  if (!rows.length) return { rows };
  rows.sort((a,b) => a.quarter.localeCompare(b.quarter));
  const phases = ['인상','동결','인하'].map(phase => {
    const group = rows.filter(row => row.phase === phase);
    return { phase, count: group.length, median: medianSpread(group) };
  });
  return {
    rows, phases, median: medianSpread(rows), recentMedian: medianSpread(rows.slice(-8)),
    withinTen: rows.filter(row => Math.abs(row.spread - referencePremiumBp) <= 10 + 1e-8).length,
    mean: rows.reduce((sum, row) => sum + row.spread, 0) / rows.length,
    mae: rows.reduce((sum, row) => sum + Math.abs(row.spread - referencePremiumBp), 0) / rows.length
  };
}


function deriveMarketGroups(D) {
  const k = D?.globalKpis || {};
  const chain = D?.ib9FirmsCuriosityChain || [];
  const kisRow = (D?.promNoteDart202609 || []).find(r => r.key === 'kis');

  const sumGroup = keys => {
    const rows = chain.filter(x => keys.includes(x.key));
    const q3 = rows.reduce((s, x) => s + (x.base26Q3NoteTril ?? 0), 0);
    const est = rows.reduce((s, x) => s + (x.est27ModelNoteTril ?? 0), 0);
    return { q3, est, delta: est - q3 };
  };

  const late3 = chain.length ? sumGroup(['kiwoom', 'hana', 'shinhan']) : { q3: 3.82, est: 13.80, delta: 9.98 };
  const new2 = chain.length ? sumGroup(['samsung', 'meritz']) : { q3: 0.24, est: 8.00, delta: 7.76 };
  const noteQ3 = k.promNote26Q3ExactTril ?? 57.24;
  const note27 = k.promNote27EstTril ?? 84.00;
  const noteDelta = note27 - noteQ3;
  const totalQ3 = k.promNoteIma26Q3ExactTril ?? 61.33;
  const total27 = k.promNoteIma27EstTril ?? 89.00;
  const imaQ3 = k.ima26Q3ExactTril ?? 4.09;
  const ima27 = k.ima27EstTril ?? 5.00;
  const late5Delta = late3.delta + new2.delta;
  const late5SharePct = noteDelta > 0 ? (late5Delta / noteDelta) * 100 : 66.3;

  return {
    kisNoteTril: kisRow?.promNoteTril ?? 24.47,
    kisCapTril: kisRow?.legalCap200Tril ?? 27.10,
    kisUsagePct: kisRow?.limitUsagePct ?? 90.3,
    new2,
    noteQ3,
    note27,
    noteDelta,
    totalQ3,
    total27,
    totalDelta: total27 - totalQ3,
    totalGrowthPct: (total27 / totalQ3 - 1) * 100,
    imaQ3,
    ima27,
    late5Delta,
    late5SharePct
  };
}

const signed = (n, digits = 1) => (n < 0 ? '−' : n > 0 ? '+' : '') + fmt(Math.abs(n), digits);
const quarterLabel = key => key.slice(0, 4) + '.' + (Number(key.slice(4)) / 3) + 'Q';

function renderBacktest(D) {
  const stats = backtestFundingRate(D);
  const { rows, median, mean, mae } = stats;
  if (!rows.length) return '<p>당사 발행어음 실효금리와 기준금리를 함께 확인할 수 있는 분기가 없습니다.</p>';
  const w = 640, h = 186, left = 41, right = 14, top = 12, bottom = 31;
  const ceiling = Math.max(1, Math.ceil(Math.max(...rows.map(r => Math.max(r.actual, r.estimate)))));
  const x = i => left + (w - left - right) * i / Math.max(1, rows.length - 1);
  const y = rate => h - bottom - (h - bottom - top) * rate / ceiling;
  const series = key => rows.map((r,i) => x(i).toFixed(1) + ',' + y(r[key]).toFixed(1)).join(' ');
  const ticks = Array.from({length: ceiling + 1}, (_,i) =>
    `<line x1="${left}" x2="${w-right}" y1="${y(i)}" y2="${y(i)}" stroke="#dce5ed"/><text x="29" y="${y(i)+4}" text-anchor="end">${i}%</text>`).join('');
  const labels = rows.map((r,i) => (i % 8 === 0 && i < rows.length - 3) || i === rows.length - 1
    ? `<text x="${x(i)}" y="${h-7}" text-anchor="${i===0?'start':i===rows.length-1?'end':'middle'}">${quarterLabel(r.quarter)}</text>` : '').join('');
  return `<article class="rr-inset" id="rr-funding-backtest">
    <h3>당사 조달금리는 기준금리를 얼마나 웃돌았나?</h3>
    <p>${quarterLabel(rows[0].quarter)}~${quarterLabel(rows[rows.length-1].quarter)}의 ${rows.length}개 분기에서 실제 조달금리와 기준금리의 차이는 <b>중앙값 ${signed(median,0)}bp, 평균 ${signed(mean)}bp</b>였습니다. 이를 바탕으로 전망의 출발점을 기준금리 +30bp로 잡았습니다.</p>
    <div class="rr-plot-key"><span>당사 발행어음 실효금리</span><span>분기평균 기준금리 +30bp</span></div>
    <svg class="rr-history-plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="당사 실제 조달금리와 기준금리 가산 모형의 분기별 추이. 수치는 아래 표에서 확인할 수 있습니다.">
      ${ticks}${labels}
      <polyline points="${series('estimate')}" fill="none" stroke="#a25c09" stroke-width="2.6" stroke-dasharray="6 4"/>
      <polyline points="${series('actual')}" fill="none" stroke="#004ea2" stroke-width="3"/>
    </svg>
    <p>분기별 모형 오차의 절댓값은 평균 <b>${fmt(mae)}bp</b>였습니다. 차환이 늦게 반영되거나 특판 비중이 커지면 실제 비용은 기준선에서 벗어납니다.</p>
    ${renderGapHistory(stats)}
    <details class="rr-disclosure"><summary>분기별 실측치와 산식 보기</summary>
      <p>한국투자증권 별도 기준입니다. 포털 10년 원천표의 발행어음 실효금리를 사용했습니다. 원천표 산식은 분기 이자비용(SF321 A27)을 전·기말 평균잔액(SF325 A13+A11)으로 나누고 400을 곱해 연환산합니다. 한국은행 기준금리는 변경일부터 분기 말까지 달력 일수로 가중했습니다. 가산폭은 실제 금리에서 기준금리를 뺀 값이며, 특정 만기 고시금리와는 다를 수 있습니다.</p>
      <div class="table-wrap"><table class="data-table"><caption class="sr-only">한국투자증권 분기 실효조달금리 백테스트</caption><thead><tr><th>분기</th><th>기준금리 결정</th><th>실제 조달금리</th><th>평균 기준금리</th><th>기준금리 +30bp</th><th>실제 가산폭</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${quarterLabel(r.quarter)}</th><td>${r.phase}</td><td>${fmt(r.actual)}%</td><td>${fmt(r.policy)}%</td><td>${fmt(r.estimate)}%</td><td>${signed(r.spread)}bp</td></tr>`).join('')}</tbody></table></div>
      <p class="rr-source"><a href="#ib-funding">9사 조달금리 원천표</a> · <a href="https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&amp;menuNo=200643" target="_blank" rel="noopener">한국은행 기준금리 변경 이력</a></p>
    </details>
  </article>`;
}

function renderSpecialOfferEvidence(issues) {
  if (!issues) return '';
  function issuerCard(issuer) {
    return `<article class="rr-offer-card">
      <h4>${issuer.name}</h4>
      <p class="rr-offer-highpoint">${issuer.headline}</p>
      <dl class="rr-offer-terms">
        ${issuer.offers.map(o => `<div>
          <dt><strong>연 ${fmt(o.annualPct)}%</strong><span>${o.term}</span></dt>
          <dd><time datetime="${o.saleStart}">${o.saleStart.replaceAll('-', '.')}</time> 모집 시작 · 판매 한도 ${fmt(o.issueLimitEok, 0)}억 원</dd>
          <dd>${o.customerTerms}</dd>
        </div>`).join('')}
      </dl>
      <p class="rr-source">${issuer.sources.map(s => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a>`).join(' · ')}</p>
    </article>`;
  }

  return `<section id="rr-note-promo-evidence" class="rr-inset rr-evidence" aria-labelledby="rr-promo-title">
    <h3 id="rr-promo-title">2026년 신규 인가사들은 실제로 얼마에 모집했나?</h3>
    <p>판매 당시 세전 연 금리입니다. 차환 경쟁을 가늠하려면 금리가 적용된 기간과 모집 한도를 함께 봐야 합니다. 발행사 전체 조달원가에 미치는 영향은 이 조건으로 실제 유치한 금액에 달려 있습니다.</p>
    <div class="rr-evidence-grid">${issues.licensed2026.map(issuerCard).join('')}</div>
    <details id="rr-earlier-issuers" class="rr-disclosure">
      <summary>2025년 말 인가받은 하나·키움·신한의 2026년 특판 보기</summary>
      <div class="rr-evidence-grid">${issues.licensed2025.map(issuerCard).join('')}</div>
    </details>
  </section>`;
}

function renderGrowthFundLoan(loan) {
  if (!loan) return '';
  const drawPct = loan.drawnEok / loan.approvedEok * 100;
  const date = value => value.replaceAll('-', '.');
  return `<article id="rr-growth-fund-loan" class="rr-inset rr-evidence" aria-labelledby="rr-growth-loan-title">
    <h3 id="rr-growth-loan-title">국민성장펀드의 저리대출, 실제로 얼마를 빌렸을까?</h3>
    <p>${loan.project}에서는 승인부터 첫 차입까지 약 일곱 달이 걸렸습니다.</p>
    <dl class="rr-loan-stages">
      <div>
        <dt><time datetime="${loan.approvedOn}">${date(loan.approvedOn)}</time> · 금융위 승인액</dt>
        <dd><strong>${fmt(loan.approvedEok / 10000, 1)}조 원</strong></dd>
        <dd>첨단전략산업기금 ${fmt(loan.fundShareEok / 10000, 0)}조 원은 국고채 수준, 5대 시중은행 ${fmt(loan.bankShareEok, 0)}억 원은 연 3%대로 공급하는 조건이었습니다.</dd>
      </div>
      <div>
        <dt><time datetime="${loan.balanceAsOf}">${date(loan.balanceAsOf)}</time> · 실제 차입잔액</dt>
        <dd><strong>${fmt(loan.drawnEok, 0)}억 원</strong> · 승인액의 ${fmt(drawPct, 0)}%</dd>
        <dd>삼성전자 별도 공시상 ‘한국산업은행 등’ 차입금의 연이자율은 ${fmt(loan.rateLowPct, 1)}~${fmt(loan.rateHighPct, 1)}%, 만기는 ${loan.tenorYears}년(${date(loan.maturesOn)})입니다. 공시는 대주별 인출액이나 금리를 나누어 표시하지 않습니다.</dd>
      </div>
    </dl>
    <p class="rr-source">${loan.sources.map(s => `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a>`).join(' · ')}</p>
    <p class="rr-evidence-note"><b>기업여신 경쟁에 주는 의미</b> 우량 기업에 장기 정책자금 약정이 있으면, 증권사가 같은 사업에 새로 대출할 때 차주가 비교할 금리가 생깁니다. 승인 한도 가운데 차주가 실제로 인출하는 시점과 규모를 보면 경쟁 압력이 언제 나타날지 가늠할 수 있습니다.</p>
  </article>`;
}

function renderGrowthScenario(evidence) {
  const increaseBp = 2 * 25;
  const funding = policyRateAtReview + referencePremiumBp/100;
  const total = RATE_RESPONSE_DEFAULTS.totalNoteTril;
  return `<aside class="rr-chart-interpret" id="rr-growth-scenario">
    <h3>반도체 호황이 가계 소비로 이어지면, 발행어음 마진은 얼마나 줄어들까?</h3>
    <p>반도체 수출 호조가 이어지고 기업 이익이 성과급과 배당으로 가계에 돌아가면 소비가 늘 수 있습니다. 늘어난 수요가 물가를 밀어 올리면 한국은행의 추가 금리 인상 압력도 커집니다.</p>
    <p>과거 당사 조달 실적을 바탕으로 발행어음 조달금리를 <b>기준금리 +${referencePremiumBp}bp</b>로 가정했습니다. 11월 26일 기준금리 ${fmt(policyRateAtReview)}%에서 두 차례 더 올리면 다음과 같습니다.</p>
    <div class="rr-rate-impact">
      <div><span>기준금리 · 25bp씩 두 차례</span><b>${fmt(policyRateAtReview)}% → ${fmt(policyRateAtReview+increaseBp/100)}%</b></div>
      <div><span>발행어음 조달금리 추정</span><b>${fmt(funding)}% → ${fmt(funding+increaseBp/100)}%</b></div>
      <div><span>운용금리 고정 시</span><b>발행어음 NIM −${increaseBp}bp</b></div>
    </div>
    <p>발행어음 ${total}조 원 전액을 새 금리로 차환해 1년간 유지하면 이자비용이 <b>${fmt(total*increaseBp,0)}억 원</b> 늘어납니다. 장기금리가 단기금리보다 덜 오르거나 대출금리가 늦게 바뀔수록 마진 회복도 늦어집니다.</p>
    <p class="rr-source">${sourceLink(evidence.policy.decisionUrl,'한국은행 11월 26일 통화정책방향')} · ${sourceLink(evidence.gdp.url,'12월 9일 국민소득 잠정치')}</p>
  </aside>`;
}

function renderRatePaths() {
  const paths = [[0,'현재 기준선'],[1,'기본 전망'],[2,'기본 전망'],[3,'상방 예시'],[4,'상방 예시']];
  return `<article class="rr-inset" id="rr-rate-paths"><h3>내년에 인상이 두 차례를 넘으면?</h3>
    <p>2026년 12월 11일 기준 한국경제연구원은 한두 차례, 모건스탠리는 두 차례 인상을 전망했습니다. 여기에 국민배당금 등 논의 중인 정책까지 시행돼 소비가 더 늘어날 경우를 가정해 세 차례 이상 인상도 살펴봤습니다.</p>
    <div class="table-wrap"><table class="data-table"><caption>한 번에 25bp 인상, 가산폭 30bp 유지 가정</caption><thead><tr><th>추가 인상</th><th>기준금리</th><th>모형 조달금리</th><th>현재 기준선 대비</th></tr></thead><tbody>
    ${paths.map(([n,label]) => {
      const rate = policyRateAtReview + n * 0.25;
      return `<tr class="${n>2?'rr-row-warn':''}"><th scope="row">${n}회 · ${label}</th><td>${fmt(rate)}%</td><td><b>${fmt(rate+referencePremiumBp/100)}%</b></td><td>${signed(n*25,0)}bp</td></tr>`;
    }).join('')}</tbody></table></div>
    <p>세 번째 인상은 두 차례 경로보다 조달원가를 <b>25bp</b> 더 높입니다. 25조 원 전액이 재가격된 뒤 1년간 유지되면 연 <b>625억 원</b>의 추가 이자비용입니다. 실제 반영 시점은 수시물 금리 조정일과 기간물 차환일에 따라 달라집니다. 신규 사업자의 특판 경쟁은 여기에 더해질 수 있습니다.</p>
    <p class="rr-source"><a href="https://news.google.com/rss/articles/CBMiakFVX3lxTE1IZzMzLU8wZUZBcGxWSWVwclFhOFZOM3QwZklHMEN4Yi1YQ3Q0cHRXZm9MaXk4ZzJGUTBabU9fUm5NNVg5M2EyWExKdmtWQVYzSXFDa2pIRVlOT1k5ZzNoZDhIXzlWU1hza3c?oc=5" target="_blank" rel="noopener">한경연 전망 보도 · 12월 7일</a> · <a href="https://news.google.com/rss/articles/CBMidEFVX3lxTE5JcU01LVg1TDFvZ21KVG9SaVJqLWx0NEN1Wk5pcDFiWlVyZDFoVWhoc29FTDBJeHVjMENSUjhSWGJSTzZET29jb0Q1Qm1jdTlrZnlUd21uRWRRODlBZzZUZVd3bFB5YnYtM1BjcjJfVGlIRnhW0gF0QVVfeXFMT3dDLW5idmdhRk1neGtjOUp5UHpTeHZqb0ZVNmdtTEtRX0ZzWE5ubFljdE5CRmdpcDBPVm1oOFgxVHdvT0wwS2kxQmJfWmdBMG1nNVBJeE9qMzZRTC1KdDlZM1JEMnVPRGlVTzRJOE5SOEJ6RHo?oc=5" target="_blank" rel="noopener">모건스탠리 전망 보도 · 12월 1일</a> · <a href="https://news.google.com/rss/articles/CBMiVEFVX3lxTE9fZ0NrakJOZ205NnR6SGp5OTVHQjRON0o2OTZtQXdJNDczQnVwLTJfNnBsMU5MTHhIc3VkSFU3VDdzUTJKTHhWVl9TLU1mTHVLaEl5WA?oc=5" target="_blank" rel="noopener">국민배당 논의 · 12월 1일</a></p>
  </article>`;
}

// 2026 daily changes, rounded to 억 원. Preserve signs, including the two positive
// normal estimates on the decrease-only series. They are not downside quantiles.
const dailyFunding = {
  absolute: { count: 335, mean: 2764, normal95: 10509, normal99: 13718, largest: 25264, third: 23544, tenth: 17841, fifteenth: 12706 },
  decreases: { count: 112, mean: -4002, normal95: 4981, normal99: 8703, largest: -23751, third: -20307, tenth: -11656, fifteenth: -10447 }
};
const decemberFunding = {
  noteTril: 25, // Illustrative balance, separate from the transition calculator.
  demandPct: 47, // Both 2026-11 month end and 2026-12-10
  fxDepositEok: 136,
  fxBondEok: 11157
};

function currentBuffer() {
  const {noteTril,demandPct,fxDepositEok,fxBondEok} = decemberFunding;
  const {bufferTotalPct,fxCapPct} = RATE_RESPONSE_DEFAULTS;
  const demandTril = noteTril * demandPct / 100;
  const totalEok = demandTril * bufferTotalPct * 100;
  const fxEok = demandTril * fxCapPct * 100;
  return { demandTril, totalEok, fxEok, krwEok:totalEok - fxEok, holdingsEok:fxDepositEok + fxBondEok };
}

function fundingAmount(eok) {
  if (eok < 10000) return fmt(eok,0) + '억 원';
  const tril = Math.floor(eok / 10000);
  return tril + '조 ' + (eok % 10000 ? fmt(eok % 10000,0) + '억 ' : '') + '원';
}

// The cash-buffer report uses the same measured values and illustrative balance as steps 07–08.
export {dailyFunding, decemberFunding, currentBuffer, fundingAmount};
const bufferReportLink = '<a class="btn" href="#cash-buffer">현금성자산 비중 이론 · 케이스 분석 보기 →</a>';

function renderBufferSnapshot() {
  const {noteTril,demandPct,fxDepositEok,fxBondEok} = decemberFunding;
  const {bufferTotalPct,fxCapPct} = RATE_RESPONSE_DEFAULTS;
  const {demandTril,totalEok,fxEok,krwEok,holdingsEok} = currentBuffer();
  return `<figure id="rr-buffer-snapshot" class="rr-data-figure rr-position">
    <figcaption>
      <h3>당사 수시물 비중 ${demandPct}%를 적용하면 완충자산은 ${fundingAmount(totalEok)}입니다</h3>
      <p>2026년 11월 말과 12월 10일 모두 ${demandPct}%입니다. 발행어음 잔액을 ${noteTril}조 원으로 가정하면 수시물은 ${fmt(demandTril)}조 원입니다.</p>
    </figcaption>
    <div class="rr-position-grid">
      <div>
        <h4>완충자산 구성안 · 수시물의 ${bufferTotalPct}%</h4>
        <div class="rr-buffer-meter" aria-hidden="true"><i style="width:${100*krwEok/totalEok}%"></i><i style="width:${100*fxEok/totalEok}%"></i></div>
        <dl>
          <div><dt>당일 원화 최소 ${bufferTotalPct-fxCapPct}%</dt><dd>${fundingAmount(krwEok)}</dd></div>
          <div><dt>적격 외화자산 최대 ${fxCapPct}%p</dt><dd>${fundingAmount(fxEok)}</dd></div>
        </dl>
      </div>
      <div>
        <h4>외화자산 보유액 <small>2026.12.10</small></h4>
        <dl>
          <div><dt>외화예금</dt><dd>${fmt(fxDepositEok,0)}억 원</dd></div>
          <div><dt>외화국채</dt><dd>${fmt(fxBondEok,0)}억 원</dd></div>
          <div><dt>합계</dt><dd>${fmt(holdingsEok,0)}억 원</dd></div>
        </dl>
      </div>
    </div>
    <p>외화국채 보유액만으로도 ${fxCapPct}%p 한도를 웃돕니다. 실제 인정액은 담보 제공 여부와 시가 할인, 원화로 바꾸는 데 걸리는 시간을 확인해 정합니다. 외화예금과 외화국채 모두 원화 입금 전에는 당일 지급재원에서 제외합니다.</p>
  </figure>`;
}

function renderDailyFunding() {
  const {absolute, decreases} = dailyFunding;
  const {noteTril,demandPct} = decemberFunding;
  const {demandTril,totalEok} = currentBuffer();
  const {bufferTotalPct} = RATE_RESPONSE_DEFAULTS;
  const peak = Math.abs(decreases.largest);
  const scale = Math.max(peak,totalEok);
  const ranks = [['평균','mean'],['10번째','tenth'],['3번째','third'],['최대','largest']];
  const rows = [['평균','mean'],['정규분포 95%','normal95'],['정규분포 99%','normal99'],
    ['최대','largest'],['3번째','third'],['10번째','tenth'],['15번째','fifteenth']];
  return `<figure class="rr-data-figure rr-daily" id="rr-daily-funding">
    <figcaption>
      <h3>2026년 발행어음 수신 감소액 <span>감소일 ${decreases.count}일 · 감소 규모 기준</span></h3>
      <p>평균 감소액은 ${fundingAmount(-decreases.mean)}입니다. 하루에 2조 원 이상 빠진 날도 최소 세 번 있었습니다.</p>
    </figcaption>
    <div class="rr-daily-bars" style="--rr-threshold:${100*totalEok/scale}%">
      <div class="rr-daily-guide">수시물의 ${bufferTotalPct}% · ${fundingAmount(totalEok)}</div>
      ${ranks.map(([label,key])=>{
        const amount = -decreases[key];
        return `<div class="rr-daily-row${amount>totalEok?' above':''}">
          <span>${label}</span><div class="rr-daily-track" aria-hidden="true"><i style="width:${100*amount/scale}%"></i></div>
          <b>${fundingAmount(amount)}</b>
        </div>`;
      }).join('')}
    </div>
    <p class="rr-daily-base">발행어음 ${noteTril}조 원 가정 × 수시물 ${demandPct}% = ${fmt(demandTril)}조 원 <span>× ${bufferTotalPct}% = <b>약 ${fmt(totalEok/10000,1)}조 원</b></span></p>
    <p class="rr-daily-compare">10번째로 큰 감소액도 이 기준보다 ${fundingAmount(totalEok + decreases.tenth)} 작아, ${decreases.count}일 중 <b>최소 ${decreases.count-9}일</b>은 기준 안에 들었습니다. 최대 감소액은 기준의 <b>약 ${compact(peak/totalEok)}배</b>였습니다.</p>
    <p class="rr-source">수시물 비중은 2026년 11월 말과 12월 10일 기준입니다. 막대는 발행어음 전체의 하루 순감소액입니다. 수시물만의 인출액과 일중 최대 지급액은 별도 확인이 필요합니다.</p>
    <details class="rr-disclosure" id="rr-daily-detail">
      <summary>전체 변동폭과 수신 감소일 비교 · 정규분포 95%·99%와 실제 순위</summary>
      <div class="table-wrap"><table class="data-table rr-daily-table">
        <caption>2026년 일간 수신 변동 · 억 원 단위 반올림</caption>
        <thead><tr><th scope="col">구분</th><th scope="col">변동 절댓값 (${absolute.count}건)</th><th scope="col">감소일 증감액 (${decreases.count}일)</th></tr></thead>
        <tbody>${rows.map(([label,key])=>`<tr><th scope="row">${label}</th><td>${fmt(absolute[key],0)}</td><td>${signed(decreases[key],0)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p>왼쪽은 증가와 감소를 모두 포함한 변동폭입니다. 오른쪽은 감소일의 부호를 유지했습니다. 감소일의 95%·99% 추정치는 원자료에서 양수로 제시되어 큰 폭의 감소를 판단할 때는 사용하지 않았습니다.</p>
    </details>
  </figure>
  <div class="rr-daily-read">
    <h3>정규분포로 보면 큰 변동을 과소평가할 수 있습니다</h3>
    <p>전체 ${absolute.count}건의 하루 평균 변동폭은 ${fundingAmount(absolute.mean)}입니다. 정규분포로 추정한 99% 지점은 <b>${fundingAmount(absolute.normal99)}</b>입니다. 실제로는 10번째로 큰 변동폭도 <b>${fundingAmount(absolute.tenth)}</b>에 달했습니다.</p>
    <p>공모주 청약 등으로 인출이 몰릴 수 있는 날에는 예상 지급액과 원화가 들어오는 시각을 대조해 필요한 현금을 미리 확보합니다.</p>
  </div>`;
}


function renderLiquidityBasis() {
  return `<div class="rr-basis" id="rr-liquidity-basis">
    <section><h3>발행어음에 적용되는 법정 기준</h3><p>금융투자업규정 제4-102조의8 제6항은 단기금융업무에서 <b>1개월과 3개월 각각</b> 해당 기간 내 상환할 자금 이상으로 같은 기간 내 만기도래 자산을 유지하도록 합니다(각 100% 이상). 수시물 대비 당일 원화 현금을 몇 % 둘지는 별도 관리 항목입니다.</p><a class="reg-internal-link" href="?q=제4-102조의8#regulations" data-reg-jump>금융투자업규정 제4-102조의8 제6항</a></section>
    <section><h3>당사가 수시물의 10%를 두는 이유</h3><p>당사 내부 관리기준으로 공유된 수치입니다. 고객이 당일 인출할 수 있고 거액 법인 자금이 한꺼번에 빠질 수 있어, 자산이 만기 전에 현금화될 때까지 원화 지급재원을 확보하는 취지입니다. STEP 08에서 수시물의 10%와 2026년 발행어음 일간 수신 감소액을 비교합니다.</p><a href="?q=guide-demand-note-cash-buffer#questions">수시성 수신 10% 검토 자료</a></section>
    <section><h3>은행의 7%와 당사의 제안</h3><p>한국은행 지급준비제도에서 일반·특수은행의 요구불예금 등이 속하는 ‘기타예금’ 지급준비율은 <b>7%</b>입니다. 한국은행법 제55조에 근거한 지급준비제도이며, 은행의 예금 종류별 적립률입니다. 당사 원화 하한을 설계할 때는 실제 인출 기록과 현금화 속도를 기준으로 판단합니다.</p><a href="https://www.bok.or.kr/portal/main/contents.do?menuNo=200297" target="_blank" rel="noopener">한국은행 지급준비제도 · 예금 종류별 비율</a></section>
  </div>
  <p class="rr-emphasis"><b>외화국채 인정 시나리오 · 총 10%</b> 12월 17일 ALM 검토안은 원화 10%를 잠정 유지하고 장중 지급능력 검증까지 외화국채 인정을 보류합니다. 아래는 인정하는 경우의 가정입니다. 수시물 대비 최소 7%는 당일 지급 가능한 원화 현금성자산으로 두고, 나머지 최대 3%p에 한해 적격 외화국채의 인정액을 채웁니다. 외화국채가 부족하면 차액도 원화로 보유합니다. 이때 7%는 제안한 원화 하한입니다. 당일 유출 스트레스가 더 크면 원화 하한을 더 높게 잡습니다.</p>`;
}

const sourceLink = (url, label) => `<a href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const compact = n => fmt(n, Number.isInteger(+n.toFixed(1)) ? 0 : 1);
const delta = n => Math.abs(n) < 1e-7 ? '0' : (n < 0 ? '−' : '+') + compact(Math.abs(n));
const tone = n => n < -1e-7 ? 'rr-loss' : n > 1e-7 ? 'rr-gain' : '';

function renderGapHistory({ rows, phases, recentMedian, withinTen }) {
  return `<details class="rr-disclosure" id="rr-phase-analysis">
    <summary>금리 결정에 따라 가산폭이 어떻게 달랐을까?</summary>
    <p>분기 말 기준금리를 직전 분기 말과 비교했습니다. 막대는 각 구간의 조달금리 가산폭 중앙값입니다.</p>
    <div class="rr-phase-bars">${phases.filter(p=>p.count).map(p=>`<div><span>${p.phase} · ${p.count}개 분기</span>
      <strong>${signed(p.median)}bp</strong><div class="rr-spark" aria-hidden="true"><i style="width:${Math.max(0,p.median)/Math.max(1,...phases.map(x=>x.median))*100}%"></i></div></div>`).join('')}</div>
    <p>최근 ${Math.min(8,rows.length)}개 분기 중앙값은 <b>${signed(recentMedian)}bp</b>입니다. 전체 ${rows.length}개 분기 중 <b>${withinTen}개</b>에서 실제 조달금리가 ‘기준금리 +30bp’와 10bp 이내로 일치했습니다. 금리 인하기에도 기존 고금리 약정이 만기까지 남아 가산폭이 커질 수 있습니다.</p>
  </details>`;
}

function termRows(s, retail) {
  const rows = transitionByTerm(s,retail);
  const low = Math.min(0, ...rows.map(r=>r.net)), high = Math.max(0, ...rows.map(r=>r.net));
  const width = high - low || 1;
  return rows.map((row, i) => `<button type="button" class="rr-term-row" data-rr-term="${i}" aria-pressed="${s.selectedTerm===i}" aria-controls="rr-term-caption rr-choice rr-sim-output">
    <span>${row.days}</span><span>${fmt(row.ratePct)}%</span><span>${row.gapBp}bp</span>
    <span class="rr-diverging" aria-hidden="true"><i style="left:${-low*100/width}%"></i><b class="${tone(row.net)}" style="left:${100*(Math.min(0,row.net)-low)/width}%;width:${Math.abs(row.net)*100/width}%"></b></span>
    <strong class="${tone(row.net)}">${delta(row.net)}억</strong></button>`).join('');
}

function fundingBasis(s, retail) {
  const chosen = retail && s.selectedTerm >= 0 ? transitionByTerm(s,retail)[s.selectedTerm] : null;
  return chosen ? { label:'한국투자증권 개인 ' + chosen.days, ...chosen } : {
    label:'선발 4사 · 업권 만기 가중', gapBp:(weightedTermRatePct-demandRatePct)*100,
    gross:s.grossWeightedEok, net:s.netShiftWeightedEok, afterCash:s.grossWeightedEok-s.extraCashDragEok
  };
}

function renderChoice(s, retail) {
  const basis=fundingBasis(s, retail);
  const breakEven = basis.breakEvenBp ?? (basis.afterCash > 0 && s.premiumBalanceTril > 0 ? basis.afterCash / s.premiumBalanceTril : null);
  return `<div class="rr-choice-line"><span>${basis.label}</span><strong>연 ${delta(basis.net)}억 원</strong></div>
    <p>이자 절감 ${compact(basis.gross)}억 원 − 현금 보유 기회비용 ${compact(s.extraCashDragEok)}억 원${s.premiumCostEok ? ` − 우대이자 ${compact(s.premiumCostEok)}억 원` : ''}</p>
    <p>${breakEven !== null ? `우대금리가 적용되는 평잔 ${fmt(s.premiumBalanceTril)}조 원에 <b>약 ${fmt(breakEven,1)}bp</b>를 더 주면 전환 이익이 사라집니다.` : basis.afterCash <= 0 ? '우대금리를 지급하기 전에도 전환으로 남는 이익이 없습니다.' : '우대금리가 적용되는 평잔이 0원입니다.'} 법정 비율을 맞추기 위해 단기자산을 더 확보해야 한다면 그 비용도 차감해야 합니다.</p>`;
}

// Adjacent maturities with the same posted rate share one step on the curve.
function renderKisCurve(retail) {
  const rates = [retail.demandPct, ...retail.terms.map(t=>t.ratePct)];
  const labels = ['수시', '3개월 이하', '3~6개월', '6~9개월', '9개월~1년'];
  const days = ['CMA 포함', ...retail.terms.map(t=>t.days)];
  const low = Math.min(...rates), range = Math.max(...rates) - low || 1;
  const y = rate => 81 - 56 * (rate - low) / range;
  const step = rates.map((rate,i)=>`${i?'V':'M 2 '}${y(rate)} H ${i===rates.length-1?98:20*(i+1)}`).join(' ');
  const guide = chartRule(10,y(rates[0]),90,y(rates[0]),'#85a5bb','4 4');
  const curve = `<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="${step} V 100 H 2 Z" fill="#eaf3fb"/>
    <path d="${step}" stroke="${chartBlue}" fill="none" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    </svg>`;
  const points = rates.map((rate,i)=>{
    const x = 10+i*20, color = i===0 ? chartTeal : chartBlue;
    return chartRule(x,y(rate),x,99,'#ceddea','3 4')+chartPoint(x,y(rate),color,4.5)+
      chartText(x,y(rate),fmt(rate)+'%',{dy:-13,color,bold:true});
  }).join('');
  const description = rates.map((rate,i)=>`${i?days[i]:'수시·CMA'} ${fmt(rate)}%`).join(', ');
  return `<figure class="rr-kis-curve">
    <figcaption>한국투자증권 개인 원화 발행어음 <span>${retail.effectiveDate.replaceAll('-','.')} 적용 · 세전 연 금리</span></figcaption>
    ${chartSvg('rr-kis-yield-curve',description,curve+guide+points)}
    <div class="rr-tenors" aria-hidden="true">${labels.map((label,i)=>`<span>${label}<small>${days[i]}</small></span>`).join('')}</div>
  </figure>`;
}

// Compare quoted retail terms at exact day counts. No interpolation or substitution
// of a demand deposit for a missing fixed tenor. KB's one-year quote is at 360 days.
const peerTenors = [30,90,180,270];
const peerDate = value => value.slice(5).replace('-','.');
const termAt = (firm,day) => firm.terms.find(t=>t.fromDay<=day && day<=t.toDay);
const bpGap = (rate,base) => Math.round((rate-base)*100);

function retailQuotes({kisRetail:kis,peerRetail}) {
  const terms = kis.terms.map(({days,ratePct})=>{
    const [fromDay,toDay] = days.replace('일','').split('~').map(Number);
    return {fromDay,toDay,ratePct};
  });
  return [{
    key:'kis',asOf:kis.effectiveDate,dateKind:'시행',demandPct:kis.demandPct,
    demandLabel:'수시형·CMA',yearDays:365,terms,
    note:'7~30일, 31~60일, 61~90일은 같은 금리입니다. 271~364일과 365일도 금리가 같아 합쳐 표시했습니다.',
    sources:[{url:kis.url,label:'한국투자증권 금리 변경 공지'}]
  },...peerRetail.firms];
}

function peerDetail(firm,name) {
  const terms = firm.terms.map(t=>{
    const tenor = (t.fromDay===t.toDay?'':t.fromDay+'~')+t.toDay+'일';
    return `<div><dt>${tenor}</dt><dd>${fmt(t.ratePct)}%${t.asOf?` <small>${peerDate(t.asOf)} 기준</small>`:''}</dd></div>`;
  }).join('');
  return `<tr class="rr-quote-detail" id="rr-quote-${firm.key}" hidden>
    <td colspan="8">
      <h4>${name} · ${firm.asOf.replaceAll('-','.')} ${firm.dateKind}</h4>
      <dl><div><dt>${firm.demandLabel}</dt><dd>${fmt(firm.demandPct)}%</dd></div>${terms}</dl>
      <p>${firm.note}</p>
      <div class="rr-quote-links">${firm.sources.map(s=>sourceLink(s.url,s.label)).join('')}</div>
    </td>
  </tr>`;
}

function renderPeerQuotes(D) {
  const evidence=D.rateResponseEvidence;
  if (!evidence.peerRetail) return '';
  const firms=retailQuotes(evidence);
  const kis=firms[0];
  const names=new Map(D.promNoteDart202609.map(r=>[r.key,r.firm]));
  const rateCell=(label,quote,baseline,suffix='')=>{
    if (!quote) return `<td data-label="${label}"><span aria-label="해당 약정 없음">—</span></td>`;
    const diff=bpGap(quote.ratePct,baseline);
    const extra=quote.asOf?`<small class="rr-quote-older">${peerDate(quote.asOf)} 기준</small>`:suffix?`<small>${suffix}</small>`:'';
    return `<td data-label="${label}">
      <span class="rr-quote-rate">${fmt(quote.ratePct)}%</span>
      <span class="rr-quote-diff" data-sign="${Math.sign(diff)}">${signed(diff,0)}bp</span>${extra}
    </td>`;
  };
  const rows=firms.map(firm=>{
    const name=names.get(firm.key);
    const year=termAt(firm,firm.yearDays);
    const spread=bpGap(year.ratePct,firm.demandPct);
    const fixed=peerTenors.map(day=>rateCell(day+'일',termAt(firm,day),termAt(kis,day).ratePct)).join('');
    return `<tbody data-peer="${firm.key}">
      <tr class="rr-quote-row">
        <th scope="row"><button type="button" aria-expanded="false" aria-controls="rr-quote-${firm.key}" data-peer-open>
          <span>${name}</span><small>${peerDate(firm.asOf)} ${firm.dateKind}</small>
        </button></th>
        ${rateCell('수시·CMA',{ratePct:firm.demandPct},kis.demandPct,firm.key==='nh'?'CMA':'')}
        ${fixed}
        ${rateCell('1년',year,termAt(kis,firm.yearDays).ratePct,firm.yearDays===365?'':firm.yearDays+'일')}
        <td class="rr-quote-spread" data-label="1년 − 수시"><b>${spread}bp</b><i aria-hidden="true" style="--fill:${Math.min(100,Math.max(0,spread/1.5))}%"></i></td>
      </tr>${peerDetail(firm,name)}
    </tbody>`;
  }).join('');
  return `<details class="rr-disclosure rr-peers" id="rr-peer-rates">
    <summary>9사 만기별 발행어음 금리 비교 <span>수시·CMA부터 1년물까지</span></summary>
    <div class="rr-quote-head">
      <div><h3>개인 원화 발행어음 일반금리</h3>
        <span>${evidence.peerRetail.checkedOn.replaceAll('-','.')} 자료 확인 · 세전 연율 · 특판 및 적립식 제외</span>
      </div>
      <div role="group" aria-label="비교 기준" class="rr-quote-mode">
        <button type="button" data-peer-mode="rate" aria-pressed="true" aria-controls="rr-quote-table">연 금리</button>
        <button type="button" data-peer-mode="diff" aria-pressed="false" aria-controls="rr-quote-table">한투 대비 (bp)</button>
      </div>
    </div>
    <p class="rr-quote-guide" id="rr-quote-help" aria-live="polite">
      <span class="rr-quote-rate">회사명을 누르면 전체 약정 구간과 출처가 열립니다.</span>
      <span class="rr-quote-diff">같은 일수의 한국투자증권 금리보다 높으면 +, 낮으면 −로 표시합니다. 1bp는 0.01%p입니다.</span>
      마지막 열은 각 회사의 1년물과 수시물 간 금리차입니다.
    </p>
    <table id="rr-quote-table" aria-describedby="rr-quote-help rr-quote-foot" aria-label="증권사별 개인 원화 발행어음 금리 비교">
      <thead><tr><th scope="col">증권사 · 기준일</th><th scope="col">수시·CMA</th>
        ${peerTenors.map(day=>`<th scope="col">${day}일</th>`).join('')}
        <th scope="col">1년</th><th scope="col">1년 − 수시</th>
      </tr></thead>${rows}
    </table>
    <div id="rr-quote-foot">
      <p>해당 일수의 약정물이 없으면 ‘—’로 표시합니다. KB의 1년물은 360일, 나머지는 365일입니다. NH는 발행어음형 CMA 금리로 비교했습니다.</p>
      <p>주황색 날짜는 다른 시점에 확인한 금리입니다. 키움·하나·삼성·메리츠는 일부 구간에 공개된 앱 화면이나 보도·비교 자료를 사용했습니다. 이 표는 참고용이며 STEP 07의 계산에는 영향을 주지 않습니다.</p>
    </div>
  </details>`;
}

function bindPeerQuotes(root) {
  const panel=root.querySelector('#rr-peer-rates');
  if (!panel) return;
  const modes=panel.querySelectorAll('[data-peer-mode]');
  for (const button of modes) button.addEventListener('click',()=>{
    panel.classList.toggle('is-relative',button.dataset.peerMode==='diff');
    for (const item of modes) item.setAttribute('aria-pressed',String(item===button));
  });
  for (const button of panel.querySelectorAll('[data-peer-open]')) {
    const detail=panel.querySelector('#'+button.getAttribute('aria-controls'));
    button.addEventListener('click',()=>{
      detail.hidden=!detail.hidden;
      button.setAttribute('aria-expanded',String(!detail.hidden));
    });
  }
}

function demandScenario(s) {
  const base = RATE_RESPONSE_DEFAULTS.baseDemandPct;
  return `${base}% → ${compact(s.targetDem)}% <small>(${delta(s.targetDem - base)}%p)</small>`;
}

function renderFundingMix(s, D) {
  const m = D.shortYieldCurveAndMaturity?.maturityBuckets26Q1;
  if (!m) return '';
  const demand = m.estimatedDemandShareRangePct.join('~') + '%';
  const shortEok = m.buckets[0].amountEok + m.buckets[1].amountEok;
  const balance = eok => fmt(eok/10000,2) + '조 원';
  return `<article class="rr-note-mix" id="rr-note-mix" aria-labelledby="rr-mix-title">
    <h3 id="rr-mix-title">발행어음의 절반가량은 이미 수시물입니다 <span>업권 잔액 기준 · 만기 통계 2026년 3월 말</span></h3>
    <dl>
      <div><dt>수시물 추정 비중</dt><dd>${demand}</dd></div>
      <div><dt>3개월 이하 · 수시물 포함</dt><dd>${fmt(m.under3mSharePct,1)}%</dd></div>
      <div><dt>수시물 비중 확대 가정</dt><dd id="rr-mix-scenario">${demandScenario(s)}</dd></div>
    </dl>
    <details class="rr-disclosure" id="rr-mix-detail">
      <summary>만기별 잔액과 수시물 추정 근거 · 증권사 사례 보기</summary>
      <table>
        <caption>업권 발행어음 만기 분포 · ${m.basePeriod}</caption>
        <thead><tr><th scope="col">만기</th><th scope="col">잔액</th><th scope="col">전체 비중</th></tr></thead>
        <tbody>${m.buckets.map(b=>`<tr><th scope="row">${b.bucket}</th><td>${balance(b.amountEok)}</td>
          <td><span aria-hidden="true"><i style="width:${b.sharePct}%"></i></span>${fmt(b.sharePct,1)}%</td></tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">합계</th><td>${balance(m.totalEok)}</td><td>100%</td></tr></tfoot>
      </table>
      <p><b>3개월 이하 ${fmt(m.under3mSharePct,1)}%</b>는 첫 두 구간의 잔액(${balance(shortEok)})을 전체 잔액으로 나눈 값입니다. 1개월 이하에는 수시물과 단기 약정물이 함께 들어갑니다.</p>
      <p><b>수시물 ${demand}</b>는 금융투자협회의 발행어음형 CMA 잔액(${m.cmaNoteBalanceRangeTril.map(n=>fmt(n,1)).join('~')}조 원)에 일반계좌와 법인 수시물 추정액을 더해 산정했습니다. 당사는 2026년 11월 말과 12월 10일 모두 수시물 비중이 ${decemberFunding.demandPct}%입니다. 아래 손익 예시는 비교를 위해 ${RATE_RESPONSE_DEFAULTS.baseDemandPct}%에서 출발합니다.</p>
      <p class="rr-source"><b>출시 초기 사례</b> · 수시물 비중은 하나증권 약 10%, 신한투자증권 약 50%로 추정했습니다. 회사마다 집계 시점이 달라 현재 잔액 기준으로 비교하기 어렵습니다. <a href="?q=guide-yield-curve-short-funding#questions" data-qa-jump="guide-yield-curve-short-funding">수시물과 기간물 구성 Q&amp;A →</a></p>
    </details>
  </article>`;
}

// Company observations stay separate from both the scenario inputs and the December snapshots.
function renderKisQuarterlyFunding(rows) {
  if (!rows?.length) return '';
  const byPeriod = new Map(rows.map(r=>[r.quarter, r]));
  const years = [...new Set(rows.map(r=>r.quarter.slice(0,4)))].sort();
  const quarters = [1,2,3,4];
  const ratio = r => r.avgBalanceEok > 0 ? 100*r.dailyNew1yEok/r.avgBalanceEok : null;
  const amountScale = Math.max(100, Math.ceil(Math.max(...rows.map(r=>r.dailyNew1yEok))/100)*100);
  const ratioScale = Math.max(0.3, ...rows.map(r=>ratio(r) ?? 0));
  const table = (label, kind, value, unit, digits, max) => `<table class="rr-quarter-table rr-quarter-${kind}">
    <caption>${label}</caption>
    <thead><tr><th scope="col">연도</th>${quarters.map(q=>`<th scope="col">${q}분기</th>`).join('')}</tr></thead>
    <tbody>${years.map(year=>`<tr><th scope="row">${year}</th>${quarters.map(q=>{
      const period = `${year}Q${q}`;
      const r = byPeriod.get(period);
      const n = r && value(r);
      if (!Number.isFinite(n)) return '<td>—</td>';
      return `<td data-period="${period}">${fmt(n,digits)}${unit}${r.provisional?'<sup aria-label="잠정">*</sup>':''}${max?
        `<span aria-hidden="true"><i style="width:${100*n/max}%"></i></span>`:''}</td>`;
    }).join('')}</tr>`).join('')}</tbody>
  </table>`;
  const start = byPeriod.get('2026Q1'), end = byPeriod.get('2026Q4');
  // Same quarter a year apart avoids comparing an unfinished Q4 with a full quarter.
  const prior = byPeriod.get('2025Q3'), recent = byPeriod.get('2026Q3');
  const growth = (before,after) => signed(100*(after/before-1))+'%';
  const perTrillion = r => fmt(ratio(r)*100,1)+'억 원';
  const comparison = prior?.dailyNew1yEok > 0 && ratio(prior) != null && recent && ratio(recent) != null
    ? `<div class="rr-quarter-comparison">
        <b>수신 평잔 1조 원당 1년물 일평균 신규 조달액</b>
        <span>2025년 3분기 <strong>${perTrillion(prior)}</strong> → 2026년 3분기 <strong>${perTrillion(recent)}</strong></span>
        <p>전년 동기 대비 전체 수신 평잔 ${growth(prior.avgBalanceEok,recent.avgBalanceEok)} · 1년물 일평균 신규 조달액 ${growth(prior.dailyNew1yEok,recent.dailyNew1yEok)}</p>
      </div>` : '';
  return `<details class="rr-disclosure rr-funding-detail" id="rr-quarterly-funding" open>
    <summary>당사 분기별 수시물 비중과 1년물 일평균 신규 조달액 · 2024~2026년</summary>
    <div class="rr-quarter-grid">
      ${table('수시물 비중','share',r=>r.demandSharePct,'%',0,100)}
      ${table('1년물 일평균 신규 조달액 · 억 원','new',r=>r.dailyNew1yEok,'',0,amountScale)}
    </div>
    ${start && end ? `<div class="rr-quarter-change"><span>2026년 1분기 대비 4분기</span>
      <b>수시물 비중 ${delta(end.demandSharePct-start.demandSharePct)}%p</b>
      <b>1년물 일평균 ${delta(end.dailyNew1yEok-start.dailyNew1yEok)}억 원</b></div>` : ''}
    <p>1년물 모집을 줄일 때 수시물로 그만큼 채우지 못하면 발행어음 총잔액도 줄어들 수 있습니다.</p>
    <p class="rr-source">* 2026년 4분기는 잠정치입니다. STEP 07·08의 ${decemberFunding.demandPct}%는 11월 말과 12월 10일 각각의 수시물 비중입니다.</p>
    <details class="rr-disclosure rr-funding-detail" id="rr-quarterly-ratio">
      <summary>전체 수신 평잔 대비 1년물 일평균 신규 조달 비율 보기</summary>
      ${comparison}
      <div class="rr-quarter-grid">
        ${table('발행어음 전체 수신 평잔 · 억 원','balance',r=>r.avgBalanceEok,'',0)}
        ${table('수신 평잔 대비 일평균 신규 조달 비율','ratio',ratio,'%',3,ratioScale)}
      </div>
      <p class="rr-source">비율(%) = 1년물 일평균 신규 조달액 ÷ 같은 분기 발행어음 전체 수신 평잔 × 100</p>
    </details>
  </details>`;
}

function renderTermAnalysis(s, D) {
  const retail = D.rateResponseEvidence.kisRetail;
  const gap = transitionByTerm(s,retail).at(-1).gapBp;
  return `<article class="rr-inset rr-evidence" id="rr-kis-terms">
    <h3>수시물은 1년물보다 ${gap}bp 낮고, 90일 이하 약정물과 금리가 같습니다</h3>
    ${renderKisCurve(retail)}
    <div class="rr-sim-controls" aria-label="기간물 전환 가정">
      <label>발행어음 <input type="number" id="rr-term-total" min="1" max="100" step="0.01" value="${s.totalTril}">조 원</label>
      <label>수시물 ${RATE_RESPONSE_DEFAULTS.baseDemandPct}%에서 <input type="number" id="rr-term-dem" min="${RATE_RESPONSE_DEFAULTS.baseDemandPct}" max="80" step="1" value="${s.targetDem}">%로</label>
      <button class="btn" type="button" data-rr-reset>기본 예시 복원</button>
    </div>
    <div id="rr-term-caption" class="rr-term-result" aria-live="polite">${termCaption(s,retail)}</div>
    ${renderPeerQuotes(D)}
    <details class="rr-disclosure" id="rr-term-comparison">
      <summary>만기별 손익 비교 · STEP 07 적용 기준 <span id="rr-term-basis">${fundingBasis(s,retail).label}</span></summary>
      <p>한국투자증권은 7~30일, 31~60일, 61~90일에 같은 금리를 적용합니다. 271~364일과 365일도 금리가 같아 한 구간으로 묶었습니다.</p>
      <div class="rr-terms" role="group" aria-label="전환 대상 만기 선택">
        <div class="rr-term-row rr-labels" aria-hidden="true"><span>약정 기간</span><span>금리</span><span>금리차</span><span>손익 비교</span><span>연간 손익</span></div>
        <div id="rr-term-rows">${termRows(s,retail)}</div>
      </div>
      <p class="rr-source">약정 기간을 선택하면 해당 만기의 전환 손익을 STEP 07에 적용합니다. <button type="button" data-rr-term="-1" class="rr-reference" aria-pressed="true">업권 가중 예시로 보기</button></p>
      <div id="rr-choice" class="rr-choice" aria-live="polite">${renderChoice(s,retail)}</div>
      <p class="rr-evidence-note">수시물 전환 후 1개월과 3개월 내 상환액을 각각 같은 기간에 만기가 오는 자산과 비교해 유동성비율이 모두 100% 이상인지 확인합니다.</p>
    </details>
    <details class="rr-disclosure" id="rr-premium"><summary>기존 고객에게도 우대금리를 더 주면 얼마가 들까?</summary>
      <p>금리 조정 시 CMA는 시행일부터, 일반 수시물·기간물은 신규 입금분부터 적용합니다. 아래에는 수시물 유치를 위해 추가로 지급할 금리와 그 금리가 실제로 적용될 평잔만 넣습니다. 공통 기준금리 인상분은 제외합니다.</p>
      <div class="rr-sim-controls">
        <label>우대 적용 평잔 <input id="rr-premium-book" type="number" min="0" max="${s.targetDemandTril}" step="0.01" value="${s.premiumBalanceTril}">조 원</label>
        <label>추가 우대금리 <input id="rr-premium-bp" type="number" min="0" max="200" step="1" value="${s.premiumBp}">bp</label>
      </div>
      <div id="rr-premium-impact">${premiumImpact(s,retail)}</div>
    </details>
    <p class="rr-source">${sourceLink(retail.url,'한국투자증권 · 퍼스트 원화 발행어음 수익률 조정 안내')}</p>
  </article>`;
}

function termCaption(s,retail) {
  const term = transitionByTerm(s,retail).at(s.selectedTerm);
  const tenor = s.selectedTerm === -1 || s.selectedTerm === retail.terms.length-1 ? '1년물' : term.days+'물';
  const savingBp = (term.gross - s.premiumCostEok) / s.totalTril;
  const change = Math.abs(savingBp)<1e-7 ? '변동 없음' : `${compact(Math.abs(savingBp))}bp ${savingBp>0?'하락':'상승'}`;
  const premium = s.premiumCostEok ? ` − 우대금리 비용 ${compact(s.premiumCostEok)}억 원` : '';
  return `<div><b>${tenor} ${fmt(s.shiftedTril)}조 원을 수시물로 전환하면</b><strong class="${tone(term.net)}">연 ${delta(term.net)}억 원</strong></div>
    <p><b>전체 조달금리 ${change}</b> · 이자 절감 ${compact(term.gross)}억 원 − 현금 보유 기회비용 ${compact(s.extraCashDragEok)}억 원${premium}</p>
    <small>전환액의 ${RATE_RESPONSE_DEFAULTS.bufferTotalPct}%를 현금으로 보유할 때의 기회비용은 ${compact(s.addedBufferEok)}억 원 × 연 ${fmt(s.pickupBp/100)}%p입니다. 외화국채 인정 효과는 STEP 07에서 더합니다.</small>`;
}

function premiumImpact(s,retail) {
  const example=transitionByTerm(s,retail)[1];
  return `<p>추가 비용은 연 <b>${compact(s.premiumCostEok)}억 원</b>입니다. 우대 적용 평잔은 수시물 잔액 ${fmt(s.targetDemandTril)}조 원 이내로 제한합니다.</p>
  <div class="rr-premium-grid">${[5,10,15,20].map(bp=>`<div><span>+${bp}bp</span><b>${compact(s.premiumBalanceTril*bp)}억 원</b></div>`).join('')}</div>
  <p>91~180일물 전환 효과는 우대 전 연 ${delta(example.afterCash)}억 원, 입력한 우대금리를 반영하면 연 ${delta(example.net)}억 원입니다.</p>`;
}

function renderFundingEffect(s) {
  return `<h3>시장 평균을 적용한 참고 시나리오</h3>
    <p>기간물 ${fmt(s.shiftedTril)}조 원을 교체한다고 가정합니다. 아래는 연간 이자 절감액입니다.</p>
    <div class="table-wrap"><table class="data-table"><caption>선발 4사 · 2026.11.13 고시금리 기준</caption>
    <thead><tr><th scope="col">대체 대상</th><th scope="col">금리차</th><th scope="col">전체 원가 하락</th><th scope="col">절감액</th></tr></thead>
    <tbody><tr><th scope="row">만기 가중</th><td>${fmt((weightedTermRatePct-demandRatePct)*100,1)}bp</td><td>${fmt(s.weightedSavingBp,1)}bp</td><td>${compact(s.grossWeightedEok)}억</td></tr>
    <tr><th scope="row">1년물</th><td>${fmt((oneYearRatePct-demandRatePct)*100,0)}bp</td><td>${fmt(s.oneYearSavingBp,1)}bp</td><td>${compact(s.grossOneYrEok)}억</td></tr></tbody></table></div>
    <p>현금 보유 기회비용 ${compact(s.extraCashDragEok)}억 원${s.premiumCostEok ? `과 우대이자 ${compact(s.premiumCostEok)}억 원` : ''}을 차감하면 만기 가중 예시는 연 ${delta(s.netShiftWeightedEok)}억 원, 1년물 예시는 연 ${delta(s.netShiftOneYrEok)}억 원입니다.</p>`;
}

// All three bars share a scale. Only the last two hold the demand mix constant.
function renderCashBridge(s) {
  const d = RATE_RESPONSE_DEFAULTS;
  const released = s.initialKrwEok - s.krwFloorEok;
  const movement = Math.abs(released) < 1e-7 ? '처음과 같습니다'
    : `처음보다 ${compact(Math.abs(released))}억 원 ${released > 0 ? '적습니다' : '많습니다'}`;
  const row = (name, share, demand, cash, bonds = 0) => `<div class="rr-bridge-row">
    <div><b>${name}</b><small>수시물 ${compact(share)}% · ${fmt(demand)}조 원</small></div>
    <div class="rr-bridge-track" aria-hidden="true">
      <i style="width:${cash / s.totalBufferEok * 100}%"></i><i style="width:${bonds / s.totalBufferEok * 100}%"></i>
    </div>
    <strong>${compact(cash)}억 원</strong>
  </div>`;
  return `<figure class="rr-cash-bridge" id="rr-cash-bridge">
    <figcaption>
      <h4>인출에 대비해 원화를 얼마나 남겨야 할까?</h4>
      <div class="rr-bridge-key"><span>필요한 원화</span><span>외화국채 인정액 ${compact(s.fxRecognizedEok)}억 원</span></div>
    </figcaption>
    ${row('① 전환 전',d.baseDemandPct,s.initialDemandTril,s.initialKrwEok)}
    ${row('② 수시물 전환 후',s.targetDem,s.targetDemandTril,s.totalBufferEok)}
    ${row('③ 외화국채 반영 후',s.targetDem,s.targetDemandTril,s.krwFloorEok,s.fxRecognizedEok)}
    <div class="rr-bridge-diff">
      <div><b>② → ③  외화국채 인정으로 운용할 수 있는 원화</b>
        <span>${compact(s.totalBufferEok)}억 원 − ${compact(s.krwFloorEok)}억 원</span>
      </div>
      <strong id="rr-fx-amount">${compact(s.fxRecognizedEok)}억 원</strong>
    </div>
    <p>${s.fxCap > 0
      ? `<b>수시물 ${fmt(s.targetDemandTril)}조 원 × ${compact(s.fxCap)}% = ${compact(s.fxRecognizedEok)}억 원</b>. 이만큼을 보유 외화국채로 채우면 원화로 남겨 둘 비중은 ${d.bufferTotalPct}%에서 ${compact(d.bufferTotalPct-s.fxCap)}%로 낮아집니다.`
      : `외화국채를 인정하지 않으면 수시물의 ${d.bufferTotalPct}%를 모두 원화로 보유합니다.`}</p>
    <p class="rr-bridge-base">① → ③  ${s.shiftedTril > 0 ? `수시물 증가로 필요한 원화가 먼저 ${compact(s.totalBufferEok-s.initialKrwEok)}억 원 늘었습니다. ` : ''}최종 원화 필요액은 <b>${movement}</b>.</p>
  </figure>`;
}

function reinvestmentDetails(s) {
  const part = (label, demand, released, income) => `<div class="rr-release-part">
    <div><b>${label}</b> <span>${fmt(demand)}조 원 × ${compact(s.fxCap)}%</span></div>
    <div aria-hidden="true" class="rr-release-track"><i style="width:${s.fxRecognizedEok ? 100*released/s.fxRecognizedEok : 0}%"></i></div>
    <strong>${compact(released)}억 원</strong><span>연 ${compact(income)}억 원</span>
  </div>`;
  return `<details class="rr-disclosure" id="rr-reinvestment-detail">
    <summary>${s.fxRecognizedEok ? `${compact(s.fxRecognizedEok)}억 원을 기존 수시물과 늘린 수시물로 나눠 보면?` : '외화국채 인정액 계산 보기'}</summary>
    <div class="rr-release-parts">
      ${part('기존 수시물',s.initialDemandTril,s.baseReleasedEok,s.baseFxEok)}
      ${part('늘린 수시물',s.shiftedTril,s.extraReleasedEok,s.extraFxEok)}
      <div class="rr-release-part rr-release-total">
        <b>합계</b><span aria-hidden="true"></span><strong>${compact(s.fxRecognizedEok)}억 원</strong><span>연 ${compact(s.fxAddonEok)}억 원</span>
      </div>
    </div>
    <p>확보한 원화를 운용해 현금 보유 때보다 연 ${fmt(s.pickupBp/100)}%p 더 번다고 가정합니다. 이미 받던 외화국채 이자는 제외했습니다.</p>
  </details>`;
}

// Show the funding rate separately from both uses of the same return spread.
function renderYearlyEffects(s, basis) {
  const interest = basis.gross - s.premiumCostEok;
  const foregone = s.extraCashDragEok;
  const income = s.fxAddonEok;
  const combined = interest - foregone + income;
  const low = Math.min(0,interest,-foregone);
  const scale = Math.max(0,interest,income) - low || 1;
  const pct = n => +(100 * n / scale).toFixed(6);
  const spread = fmt(s.pickupBp/100) + '%p';
  const buffer = RATE_RESPONSE_DEFAULTS.bufferTotalPct;
  const premium = s.premiumCostEok ? ` − 우대이자 ${compact(s.premiumCostEok)}억 원` : '';
  const average = interest / s.totalTril;
  const rateChange = Math.abs(average)<1e-7 ? '전체 조달금리는 그대로입니다.'
    : `${s.premiumCostEok ? '우대이자를 반영하면' : '금리가 낮은 수시물로 바꾸면'} 전체 조달금리가 ${compact(Math.abs(average))}bp ${average > 0 ? '낮아집니다' : '높아집니다'}.`;
  const row = (id, title, amount, explanation, formula, color='') => `<div class="rr-year-row ${amount < 0 ? 'rr-loss' : color}">
    <b>${title}</b>
    <div class="rr-year-track" aria-hidden="true" style="--origin:${pct(-low)}%">
      <i style="left:${pct(Math.min(0,amount)-low)}%;width:${pct(Math.abs(amount))}%"></i>
    </div>
    <strong id="${id}">${delta(amount)}억 원</strong>
    <p>${explanation} <span>${formula}</span></p>
  </div>`;
  return `<section class="rr-year-effects" aria-labelledby="rr-year-title">
    <h4 id="rr-year-title">연간 이익은 얼마나 달라질까? <small>세전 기준</small></h4>
    <p class="rr-year-assumption">${s.pickupBp > 0
      ? `다른 자산에 투자하면 현금으로 둘 때보다 연 <b>${spread}</b> 더 번다고 가정합니다.`
      : '운용자산과 현금의 수익률이 같다고 가정합니다.'}</p>
    ${row('rr-funding-net',interest < 0 ? '조달이자 증가' : '조달이자 절감',interest,
      rateChange,
      `전환액 ${fmt(s.shiftedTril)}조 원 × 금리 차 ${fmt(basis.gapBp,2)}bp${premium}`)}
    ${row('rr-cash-cost','추가 현금 보유 기회비용',-foregone,
      !s.pickupBp ? '현금을 더 보유해도 포기하는 수익이 없습니다.' : s.shiftedTril ? `내부 기준에 따라 수시물 증가분 ${fmt(s.shiftedTril)}조 원의 ${buffer}%를 현금으로 두면 운용수익을 포기합니다.`
        : '수시물 잔액이 같아 원화를 더 보유할 필요가 없습니다.',
      `추가 현금 ${compact(s.addedBufferEok)}억 원 × 연 ${spread}`)}
    ${row('rr-fx-income','외화국채 인정 후 운용수익',income,
      s.fxCap ? `수시물 ${fmt(s.targetDemandTril)}조 원의 ${compact(s.fxCap)}%를 보유 외화국채로 채우면 그만큼 원화를 운용할 수 있습니다.`
        : '외화국채 인정 비율이 0%여서 새로 운용할 원화가 없습니다.',
      `운용할 원화 ${compact(s.fxRecognizedEok)}억 원 × 연 ${spread}`,'rr-year-invest')}
    <div class="rr-year-sum">
      <div><b>연간 세전 이익 변화</b><span>${interest < 0 ? delta(interest) : compact(interest)}억 원 − ${compact(foregone)}억 원 + ${compact(income)}억 원</span></div>
      <strong id="rr-combined" aria-live="polite" class="${combined < 0 ? 'is-loss' : ''}">${delta(combined)}억 원</strong>
    </div>
    <p class="rr-effect-basis">STEP 06 적용 금리 · ${basis.label} · 금리 차는 반올림해 표시합니다.</p>
  </section>`;
}

export function renderSimSummaryHtml(s, retail) {
  const basis = fundingBasis(s,retail);
  const liquidity = assessLiquidity(s);
  const shortfall = liquidity.topUpEok > 1e-7;
  return `${renderCashBridge(s)}
  ${renderYearlyEffects(s,basis)}
  <p id="rr-before-stress" class="${shortfall ? 'is-short' : ''}">${shortfall
    ? `STEP 08의 순유출률 ${compact(s.stressPct)}% 가정에서는 원화 <b>${compact(liquidity.topUpEok)}억 원</b>을 더 확보해야 합니다. 위 손익은 이를 반영하기 전입니다.`
    : 'STEP 08에서 가정한 순유출과 안전여유를 현재 원화 재원으로 충당할 수 있습니다.'}</p>
  ${reinvestmentDetails(s)}`;
}

function renderStress(s) {
  const result = assessLiquidity(s);
  const diff = s.krwFloorEok-s.initialKrwEok;
  const deficit = result.surplusEok < -1e-7;
  const diffText = Math.abs(diff) < 1e-7 ? '같습니다' : `${compact(Math.abs(diff))}억 원 ${diff < 0 ? '줄어듭니다' : '늘어납니다'}`;
  const stressLevels = [...new Set([5,6,7,8,10,s.stressPct])].sort((a,b)=>a-b);
  const cashBar=(label,cash,other)=>`<div class="rr-cash-row"><span>${label}</span>
      <span class="rr-cash-band" aria-hidden="true"><i style="width:${100*cash/s.totalBufferEok}%"></i><i style="width:${100*other/s.totalBufferEok}%"></i></span>
      <strong>${compact(cash)}억 원</strong></div>`;
  return `<figure class="rr-stress-figure">
    <figcaption>수시물 ${fmt(s.initialDemandTril)}조 원 → ${fmt(s.targetDemandTril)}조 원 · 당일 지급 가능한 원화는 전환 전과 비교해 ${diffText}.</figcaption>
    <div class="rr-cash-legend"><span>당일 원화</span><span>외화국채 인정액</span></div>
    ${cashBar(`전환 전 · 수시물 ${RATE_RESPONSE_DEFAULTS.baseDemandPct}%`,s.initialKrwEok,0)}
    ${cashBar(`수시물 ${compact(s.targetDem)}% · 전액 원화`,s.totalBufferEok,0)}
    ${cashBar(`수시물 ${compact(s.targetDem)}% · 국채 ${compact(s.fxCap)}%p`,s.krwFloorEok,s.fxRecognizedEok)}
  </figure>
  <div class="rr-stress-result ${deficit ? 'is-short' : ''}" aria-live="polite">
    <div><span>환전 전 순유출 ${compact(s.stressPct)}%</span><strong>${compact(result.dueEok)}억 원</strong></div>
    <div><span>안전여유 반영 후 원화 ${deficit?'부족':'잔여'}</span><strong>${compact(Math.abs(result.surplusEok))}억 원</strong></div>
    <div><span>외화국채 인정 가능 상한</span><strong>${fmt(Math.floor((result.maxFxPct + 1e-9)*100)/100,2)}%p</strong></div>
  </div>
  <p>${result.residualShortfallEok>1e-7 ?
    `완충자산을 전액 원화로 보유해도 <b>${compact(result.residualShortfallEok)}억 원</b>이 부족합니다. 추가 원화 재원을 먼저 확보해야 합니다.` :
    `${deficit ? `외화국채 인정액 중 <b>${compact(result.topUpEok)}억 원</b>을 원화로 대체해야 합니다.` : '현재 선택한 원화 규모로 가정한 순유출과 안전여유를 충당합니다.'} 인정 상한을 반영하면 외화국채 <b>${compact(result.usableFxEok)}억 원</b>을 인정할 수 있고, 여유 원화를 재투자해 얻는 수익은 연 <b>${compact(result.feasibleIncomeEok)}억 원</b>입니다.`}</p>
  <div class="table-wrap"><table class="data-table rr-sensitivity"><caption>원화 지급 민감도 · 단위 억 원, 외화국채 대금 입금 전</caption>
    <thead><tr><th scope="col">누적 순유출률</th><th scope="col">필요 원화</th><th scope="col">잔여 또는 부족</th></tr></thead>
    <tbody>${stressLevels.map(pct=>{
      const a=assessLiquidity(s,pct);
      return `<tr${pct===s.stressPct?' class="rr-selected"':''}><th scope="row">${compact(pct)}%${pct===s.stressPct?' · 선택':''}</th><td>${compact(a.dueEok)}</td><td class="${tone(a.surplusEok)}">${delta(a.surplusEok)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function yearComparison(s) {
  return `선발 4사 평균금리로 1년물만 수시물로 전환하면 세 가지 효과를 합쳐 연 ${delta(s.combinedOneYrEok)}억 원입니다.`;
}

function haircutText(s) {
  return `인정액 ${compact(s.fxRecognizedEok)}억 원을 확보하려면 시가 할인율 ${RATE_RESPONSE_DEFAULTS.haircutPct}% 기준 약 ${fmt(s.fxMarketValueEok,0)}억 원의 적격 외화국채가 필요합니다.`;
}

// Keep labels in screen pixels. Only the drawing coordinates scale with the card.
const chartBlue = '#07559b';
const chartTeal = '#08735f';
const chartRust = '#ad482c';
const chartInk = '#1b3854';
const chartAxis = '#486077';
function chartText(x, y, value, { anchor='middle', dy=0, size=14, color=chartAxis, bold=false, style='' }={}) {
  return `<text x="${x}%" y="${y}%" dy="${dy}" text-anchor="${anchor}" font-size="${size}" fill="${color}" font-weight="${bold?700:500}"${style?' class="'+style+'"':''}>${value}</text>`;
}
function chartRule(x1,y1,x2,y2,color='#d3e0e9',dash='') {
  return `<line x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%" stroke="${color}" stroke-width="1" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
}
function chartPoint(x,y,color,radius=4) {
  return `<circle cx="${x}%" cy="${y}%" r="${radius}" stroke="${color}" stroke-width="2.5" fill="white"/>`;
}
function chartSvg(id, description, drawing) {
  return `<svg id="${id}" class="rr-data-plot" width="100%" height="252" role="img" aria-label="${description}" font-family="inherit">
    <title>${description}</title>${drawing}</svg>`;
}
function chartKey(color, label, dashed=false) {
  return `<span><i aria-hidden="true" style="border-color:${color};border-top-style:${dashed?'dashed':'solid'}"></i>${label}</span>`;
}

function renderReportCurve(D) {
  const {treasuryCurves: history, treasurySource, ktb3y} = D.rateResponseEvidence;
  const latest = history.at(-1);
  const tenors = [1,2,3,5,10];
  const x = [18,37,55,74,92];
  const y = rate => 85 - (rate-3)*52;
  const colors = ['#637d94', chartBlue, chartRust];
  const styles = ['6 5', '3 4', 'none'];
  const spread = row => signed(row.spreadBp)+'bp';
  const axis = [3,3.4,3.8,4.2,4.4].map(tick =>
    chartRule(13,y(tick),96,y(tick),tick===3?'#899db0':'#d1dfe9',tick===3?'':'3 4')+
    chartText(10,y(tick),fmt(tick,1),{anchor:'end',dy:4})).join('');
  const curves = history.map((row,i) => {
    const points=tenors.map((years,j)=>[x[j],y(row['y'+years])]);
    const line=`<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points.map(pair=>pair.join(',')).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="${row===latest?3.3:2.4}" stroke-dasharray="${styles[i]}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
    return line+points.map(([cx,cy])=>chartPoint(cx,cy,colors[i],row===latest?4.5:3.5)).join('');
  }).join('');
  const plot=axis+curves+chartText(2,4,'연 %',{anchor:'start'})+
    chartText(x[0],y(latest.y1),fmt(latest.y1,3)+'%',{color:chartRust,anchor:'start',dy:-14,bold:true})+
    chartText(x[2],y(latest.y3),fmt(latest.y3,3)+'%',{color:chartRust,dy:25,bold:true})+
    tenors.map((years,i)=>chartText(x[i],85,years+'년',{dy:24,bold:true})).join('');
  const description = history.map(row=>row.label+' '+spread(row)).join(', ');
  return `<figure class="rr-data-figure" id="rr-market-curve">
    <figcaption><h3>국고채 수익률곡선</h3><p>${latest.label} 종가 기준 3년물 금리는 1년물보다 <b>${fmt(Math.abs(latest.spreadBp),1)}bp ${latest.spreadBp<0?'낮습니다':'높습니다'}.</b></p></figcaption>
    <div class="rr-plot-legend">${history.map((row,i)=>chartKey(colors[i],row.label+(row===latest?' 종가':''),row!==latest)).join('')}</div>
    ${chartSvg('rr-curve-svg','2026년 국고채 3년물과 1년물의 금리차. '+description+'.',plot)}
    <div class="rr-curve-caption">3년물 − 1년물 <span>2026년 · 최종호가수익률</span></div>
    <dl class="rr-chart-readings">
      ${history.map(row=>`<div><dt>${row.label}</dt><dd>${spread(row)}</dd></div>`).join('')}
    </dl>
    <details class="rr-figure-detail"><summary>만기별 금리와 산정 근거</summary>
      <div class="table-wrap"><table class="data-table"><caption>국고채 연 수익률 · %</caption>
        <thead><tr><th scope="col">시점</th>${tenors.map(n=>`<th scope="col">${n}년</th>`).join('')}<th scope="col">3년 − 1년</th></tr></thead>
        <tbody>${history.map(row=>`<tr><th scope="row">${row.label}</th>${tenors.map(n=>`<td>${fmt(row['y'+n],3)}%</td>`).join('')}<td>${spread(row)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p>${history.slice(0,-1).map(r=>r.label.slice(0,3)+' '+r.observations+'거래일').join(', ')}의 오후 최종호가를 평균했습니다. 금리차는 반올림 전에 계산했습니다. 같은 기준으로 고시되는 1년물부터 표시합니다.</p>
      <p>${sourceLink(treasurySource.url,'한국은행 ECOS '+treasurySource.table+' 시장금리(일별)')} · ${sourceLink(ktb3y.latest.url,ktb3y.latest.date+' 국고채 종가 대조')} · <a href="#funding">수신 전망 보기</a></p>
    </details>
  </figure>`;
}

function renderReportGdp(gdp) {
  const rows=gdp.quarters;
  const maximum=Math.max(10,Math.ceil(Math.max(...rows.flatMap(r=>[r.nominalYoy,r.nominalQoq]))/10)*10);
  const bottom=85, y=rate=>bottom-67*rate/maximum;
  const ticks=Array.from({length:maximum/10+1},(_,i)=>10*i);
  const axis=ticks.map(v=>chartRule(10,y(v),97,y(v),v?'#d3e0e9':'#8c9eaf',v?'3 4':'')+chartText(8,y(v),v,{anchor:'end',dy:4})).join('');
  const bars=rows.map((r,i)=>{
    const center=11+(i+.5)*86/rows.length;
    const label=r.quarter.replace(/^20/,'').replace('. ','.').replace(' (잠정)','');
    return [[r.nominalYoy,center-4.4,chartBlue,-11],[r.nominalQoq,center+4.4,chartTeal,-5]].map(([rate,x,color,dy])=>
      `<rect x="${x-2.7}%" y="${y(rate)}%" width="5.4%" height="${bottom-y(rate)}%" rx="2" fill="${color}"/>`+
      chartText(x,y(rate),fmt(rate,1),{dy,color,bold:true})).join('')+
      chartText(center,bottom,label,{dy:23,bold:true,style:'rr-period-label'});
  }).join('');
  const {outlook}=gdp;
  return `<figure class="rr-data-figure" id="rr-gdp-growth">
    <figcaption><h3>명목 GDP 성장률</h3></figcaption>
    <div class="rr-gdp-layout">
      <div class="rr-gdp-history">
        <div class="rr-plot-legend">${chartKey(chartBlue,'전년 동기 대비 · 원계열')}${chartKey(chartTeal,'전 분기 대비 · 계절조정')}</div>
        ${chartSvg('rr-gdp-svg','최근 4개 분기의 명목 GDP 성장률(%). '+rows.map(r=>r.quarter+' 전년비 '+fmt(r.nominalYoy,1)+'%, 전기비 '+fmt(r.nominalQoq,1)+'%').join('. '),axis+bars+chartText(8,9,'%',{anchor:'end'}))}
        <p class="rr-figure-note">2026년 3분기 명목 GDP는 전년 동기보다 <b>${fmt(rows.at(-1).nominalYoy,1)}%</b> 늘었습니다.</p>
      </div>
      <aside class="rr-gdp-outlook" aria-labelledby="rr-outlook-label">
        <div>
          <span>한국은행 경제전망</span>
          <h4 id="rr-outlook-label">${outlook.year}년 실질 GDP 성장률</h4>
        </div>
        <strong>${fmt(outlook.realGrowthPct,1)}%</strong>
        <span>연간 · 전년 대비</span>
        ${sourceLink(outlook.url,'경제전망보고서 · '+outlook.published.replaceAll('-','.'))}
      </aside>
    </div>
    <details class="rr-figure-detail"><summary>분기별 GDP 금액과 실질 성장률</summary>
      <div class="table-wrap"><table class="data-table">
        <caption>명목 GDP는 조 원, 성장률은 %. GDP 금액과 전기비는 계절조정 계열입니다.</caption>
        <thead><tr><th scope="col">분기</th><th scope="col">명목 GDP</th><th scope="col">명목 전년비</th><th scope="col">명목 전기비</th><th scope="col">실질 전기비</th></tr></thead>
        <tbody>${rows.map(row=>`<tr><th scope="row">${row.quarter}</th><td>${fmt(row.nominalSaTril,1)}조</td><td>${signed(row.nominalYoy)}%</td><td>${signed(row.nominalQoq)}%</td><td>${signed(row.realQoq)}%</td></tr>`).join('')}</tbody>
      </table></div><p>${sourceLink(gdp.url,'한국은행 · 12월 9일 국민소득 잠정치')}</p>
    </details>
  </figure>`;
}

function renderIssuerBalances(D,m) {
  const forecast = new Map(D.ib9FirmsCuriosityChain.map(r=>[r.key,r.est27ModelNoteTril]));
  const firms = D.promNoteDart202609;
  const isNew = r=>r.licensedAt.startsWith('2026-');
  const row = ({key,firm,rceptNo,promNoteTril})=>{
    const est = forecast.get(key);
    return `<tr data-issuer="${key}"><th scope="row">${sourceLink('https://dart.fss.or.kr/dsaf001/main.do?rcpNo='+rceptNo,firm)}</th><td>${fmt(promNoteTril)}</td><td>${fmt(est)}</td><td>${signed(est-promNoteTril,2)}</td></tr>`;
  };
  return `<details class="rr-figure-detail"><summary>증권사별 발행어음 잔액과 2027년 전망 · 인가 9사</summary>
    <div class="table-wrap"><table class="data-table" id="rr-issuer-balances">
      <caption>발행어음만 집계 · 조 원 · 회사명을 누르면 분기보고서가 열립니다.</caption>
      <thead><tr><th scope="col">증권사</th><th scope="col">2026년 9월 말<br>공시 잔액</th><th scope="col">2027년 말<br>전망</th><th scope="col">순증</th></tr></thead>
      <tbody class="rr-new-issuers">
        ${firms.filter(isNew).map(row).join('')}
        <tr class="rr-subtotal"><th scope="row">2026년 인가 2사</th><td>${fmt(m.new2.q3)}</td><td>${fmt(m.new2.est)}</td><td>${signed(m.new2.delta,2)}</td></tr>
      </tbody>
      <tbody>${firms.filter(r=>!isNew(r)).map(row).join('')}</tbody>
      <tfoot><tr><th scope="row">9사 합계</th><td>${fmt(m.noteQ3)}</td><td>${fmt(m.note27)}</td><td>${signed(m.noteDelta,2)}</td></tr></tfoot>
    </table></div>
    <p>삼성·메리츠는 2026년 9월에 인가받았습니다. 메리츠의 9월 말 잔액은 10월 판매 개시 전 수치입니다. 두 회사의 2027년 말 잔액은 각각 4조 원으로 가정했습니다.</p>
    <p>위 그래프는 발행어음에 IMA 잔액(2026년 9월 말 ${fmt(m.imaQ3)}조 원, 2027년 말 전망 ${fmt(m.ima27)}조 원)을 더한 값입니다. <a href="#funding">회사별 전망 근거</a></p>
  </details>`;
}

function renderReportMarket(D, m) {
  const years=D.promNoteImaTrend.filter(row=>/^\d{4}$/.test(row.period));
  // Plot year-end balances and the September observation at their actual quarter ends.
  const points=years.map(row=>({quarter:Number(row.period)*4+4,label:row.period.slice(2),total:row.total}));
  points.push({quarter:2026*4+3,label:'26.3Q',total:m.totalQ3},{quarter:2027*4+4,label:'27E',total:m.total27});
  const firstQuarter=points[0].quarter;
  const x=i=>16+77*(points[i].quarter-firstQuarter)/(points.at(-1).quarter-firstQuarter);
  const max=Math.max(30,Math.ceil(Math.max(...points.map(p=>p.total))/30)*30);
  const y=value=>85-70*value/max;
  const axis=Array.from({length:max/30+1},(_,i)=>i*30).map(v=>
    chartRule(10,y(v),97,y(v),v?'#d3e0e9':'#8c9eaf',v?'3 4':'')+chartText(8,y(v),v,{anchor:'end',dy:4})).join('');
  const history=points.slice(0,-1);
  const coordinates=history.map((row,i)=>[x(i),y(row.total)]);
  const last=history.length-1, forecast=points.length-1;
  const lines=`<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M ${x(0)},85 L ${coordinates.map(pair=>pair.join(',')).join(' ')} L ${x(last)},85 Z" fill="#e8f2fa"/>
    <polyline points="${coordinates.map(pair=>pair.join(',')).join(' ')}" fill="none" stroke="${chartBlue}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <line x1="${x(last)}" y1="${y(m.totalQ3)}" x2="${x(forecast)}" y2="${y(m.total27)}" stroke="${chartRust}" stroke-width="3" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>
    </svg>`;
  const labels=points.map((row,i)=>{
    const isForecast=i===forecast, color=isForecast?chartRust:chartBlue, value=fmt(row.total,i===last?2:1);
    return chartPoint(x(i),y(row.total),color,i>=last?4.5:3.5)+chartText(x(i),y(row.total),value,{dy:-12,color,bold:true})+
      chartText(x(i),85,row.label,{anchor:i===last-1?'end':'middle',dy:22,bold:i>=last});
  }).join('');
  const description='발행어음과 IMA 합산 잔액, 조 원. '+points.map((p,i)=>p.label+' '+p.total+(i===forecast?' 전망':'')).join(', ');
  return `<figure class="rr-data-figure" id="rr-market-balance">
    <figcaption><h3>발행어음·IMA 시장 잔액</h3><p>2021년 말부터 2027년 말 전망까지 · 조 원</p></figcaption>
    <div class="rr-plot-legend">${chartKey(chartBlue,'확인된 잔액')}${chartKey(chartRust,'2027년 말 전망',true)}</div>
    ${chartSvg('rr-market-svg',description,lines+axis+labels+chartText(2,8,'조 원',{anchor:'start'}))}
    <p class="rr-figure-note">2026년 9월 말 <b>${fmt(m.totalQ3)}조 원</b>에서 2027년 말 <b>${fmt(m.total27,1)}조 원</b>으로, 15개월간 ${fmt(m.totalDelta,2)}조 원(${signed(m.totalGrowthPct,1)}%) 증가하는 전망입니다.</p>
    ${renderIssuerBalances(D,m)}
  </figure>`;
}

// SA047, same 12 banks throughout. Personal business loans (A20) are inside A.
function bankLending({ balances }) {
  const levels = Object.fromEntries(balances.map(({ month, household, business, soho, large }) =>
    [month, { total:household + business, household, soho, corporate:business - soho, large, business }]));
  const delta = (start, end, years = 1) => Object.fromEntries(Object.keys(levels[end]).map(k =>
    [k, (levels[end][k] - levels[start][k]) / years]));
  const annual = [2021, 2022, 2023, 2024, 2025].map(year =>
    ({ year, changes:delta((year - 1) + '12', year + '12') }));
  return { annual, average:delta('202012', '202512', 5), half:delta('202512', '202606'), june:levels['202606'] };
}

// The national series and BOK bank table are in trillion won. Only SA047 is in won.
// SOHO from the household debt database is an independent estimate, never a residual.
const loanTotal = ({ household, business }) => ({ household, business, total: household + business });
const loanShare = (row, key) => row.total > 0 ? fmt(100 * row[key] / row.total, 1) + '%' : '—';
const loanAmount = n => fmt(n, 1) + '조 원';

// SA047 is reported in won. Calculate changes in won first, then display trillions.
// A20 (personal business) sits within A, so it must be removed from the corporate column.
const bankCategories = [['household','가계'], ['soho','소호'], ['corporate','법인']];
const bankPeriods = [['half','상반기 순증'], ['annual','연간 순증'], ['stock','잔액 추이']];
const toTril = won => won / 1e12;
const wonAmount = won => loanAmount(toTril(won));

export function majorBankLending({banks}) {
  const entries = banks.map(({name, balances}) => ({
    name, levels:Object.fromEntries(balances.map(r => [r.month,r]))
  }));
  const fields = ['household','business','soho','mortgage','large','other','krwTotal'];
  const amounts = (group, end, start) => {
    const row = Object.fromEntries(fields.map(k => [k, group.reduce((n,{levels}) =>
      n + levels[end][k] - (start ? levels[start][k] : 0), 0)]));
    return {...row, corporate:row.business - row.soho, total:row.household + row.business};
  };
  const years = Array.from({length:7}, (_,i)=>2020+i);
  const series = {
    half:years.map(y => [String(y), amounts(entries,y+'06',(y-1)+'12')]),
    annual:years.slice(0,-1).map(y => [String(y), amounts(entries,y+'12',(y-1)+'12')]),
    stock:years.map(y => {
      const m = y === 2026 ? '06' : '12';
      return [y+'.'+m, amounts(entries,y+m)];
    })
  };
  const byBank = entries.map(entry => ({
    name:entry.name, june:amounts([entry],'202606'),
    prior:amounts([entry],'202506','202412'), half:amounts([entry],'202606','202512')
  }));
  return {label:'4대 은행', series, byBank, june:series.stock.at(-1)[1],
    half:series.half.at(-1)[1], prior:series.half.at(-2)[1]};
}

function renderMajorSeries(key, rows) {
  const stock = key === 'stock';
  const points = rows.flatMap(([,row]) => bankCategories.map(([k]) => row[k]));
  const low = Math.min(0,...points);
  const range = Math.max(0,...points) - low || 1;
  const zero = 100 * -low / range;
  const value = n => stock ? fmt(toTril(n),1) : signed(toTril(n));
  const subtitle = {
    half:'각 연도 1~6월 순증 · 전년 말 대비',
    annual:'각 연도 1~12월 순증 · 2025년까지',
    stock:'2020~2025년 말과 2026년 6월 말 잔액'
  }[key];
  const cell = (k,row) => {
    const n = row[k];
    const bar = k==='business' ? '' : `<span class="rr-major-axis" aria-hidden="true"><i style="left:${100*(Math.min(n,0)-low)/range}%;width:${100*Math.abs(n)/range}%"></i></span>`;
    return `<td class="rr-major-${k}"><div class="rr-major-cell">${bar}
      <span class="rr-major-value">${value(n)} <small>${loanShare(row,k).replace('-', '−')}</small></span>
    </div></td>`;
  };
  return `<div data-loan-series="${key}" id="rr-major-${key}"${key==='half'?'':' hidden'}>
    <div class="rr-major-scroll">
      <table class="rr-major-chart" style="--axis:${zero}%">
        <caption>${subtitle} · 조 원 · ${stock?'잔액 비중':'순증 기여도'}</caption>
        <thead><tr><th scope="col">${stock?'시점':'연도'}</th>${bankCategories.map(([k,label]) =>
          `<th scope="col" class="rr-major-${k}"><span>${label}</span></th>`).join('')}<th scope="col" class="rr-major-business">기업계</th><th scope="col">합계</th></tr></thead>
        <tbody>${rows.map(([date,row]) => `<tr><th scope="row">${date}</th>${bankCategories.map(([k]) => cell(k,row)).join('')}${cell('business',row)}<td>${value(row.total)}</td></tr>`).join('')}</tbody>
      </table>
    </div>
    ${stock?'':'<p class="rr-share-note">순증 기여도는 각 항목의 증감액을 전체 순증액으로 나눈 값입니다. 감소한 항목이 있으면 다른 항목은 100%를 넘을 수 있습니다.</p>'}
  </div>`;
}

function renderMajorBreakdown({byBank,half}, url) {
  const show = (won,stock) => {
    const n = toTril(won);
    return stock ? fmt(n,2) : signed(n, n && Math.abs(n)<0.005 ? 3 : 2);
  };
  const table = (caption,headers,rows,stock=false) => `<div class="table-wrap"><table class="data-table">
    <caption>${caption} · 조 원</caption>
    <thead><tr><th scope="col">은행</th>${headers.map(([,label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([name,r]) => `<tr><th scope="row">${name}</th>${headers.map(([k]) =>
      `<td class="rr-num">${show(r[k],stock)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
  return `<details class="rr-disclosure rr-loan-scope" id="rr-major-breakdown">
    <summary>국민·신한·하나·우리은행별 잔액과 상반기 순증 보기</summary>
    ${table('2026년 6월 말 잔액',[...bankCategories,['total','세 항목 합계'],['other','공공·기타'],['krwTotal','원화대출 전체']],byBank.map(b=>[b.name,b.june]),true)}
    ${table('은행별 상반기 순증',[['household','가계'],['mortgage','그중 주담대'],['soho','소호'],['corporate','법인'],['large','그중 대기업'],['total','세 항목 합계']],
      byBank.flatMap(b=>[[b.name+' 2025',b.prior],[b.name+' 2026',b.half]]))}
    <p>2026년 상반기 소호와 법인을 합친 기업대출 순증은 <b>${wonAmount(half.business)}(${loanShare(half,'business')})</b>입니다. 법인 비중은 소호를 제외한 ${loanShare(half,'corporate')}입니다.</p>
    <p class="rr-source">${sourceLink(url,'금감원 FISIS SA047 여신종별 원화대출금')} · 가계(B) 중 주담대(B1), 소호(A20), 법인(A−A20) 중 대기업(A1). 세 항목 합계는 가계(B)와 기업(A)의 합입니다. 원화대출 전체(D)에는 공공·기타(C)도 들어갑니다. 은행 간 대여금은 제외합니다.</p>
    <p class="rr-source">순증은 해당 기간 말 잔액에서 전년 말 잔액을 뺀 값입니다. 상환·매각 등도 반영됩니다. 합계와 비중은 원 단위로 계산한 후 반올림했습니다.</p>
  </details>`;
}

// Compare Q2 and Q3 within the same disclosure series. SA047 has a different perimeter.
function renderBankDisclosure(banks) {
  const sum = key => banks.reduce((total,b)=>total+b[key],0);
  const june = sum('juneEok');
  const september = sum('septemberEok');
  const delta = (a,b) => signed((b-a)/10000,2);
  const amounts = (a,b) => `<td>${fmt(a/10000)}</td><td>${fmt(b/10000)}</td><td>${delta(a,b)}</td>`;
  return `<details class="rr-disclosure rr-loan-scope" id="rr-bank-disclosure">
    <summary>4대 은행 경영공시 · 9월 말 원화대출 ${fmt(september/10000)}조 원 · 3분기 ${delta(june,september)}조 원</summary>
    <div class="table-wrap"><table class="data-table">
      <caption>2026년 만기별 원화대출금 합계 · 조 원</caption>
      <thead><tr><th scope="col">은행별 공시</th><th scope="col">6월 말</th><th scope="col">9월 말</th>
        <th scope="col">3분기 순증</th><th scope="col">PDF 쪽수<br>상반기 / 3분기</th></tr></thead>
      <tbody>${banks.map(b=>`<tr>
        <th scope="row">${sourceLink('https://m.kfb.or.kr/publicdata/business_regular_view.php?code='+b.kfbCode+'&data_year=2026',b.name+' ↗')}</th>
        ${amounts(b.juneEok,b.septemberEok)}<td>${b.junePdfPage} / ${b.septemberPdfPage}</td>
      </tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">4대 은행 합계</th>${amounts(june,september)}<td>—</td></tr></tfoot>
    </table></div>
    <p>3분기 순증은 두 시점 모두 은행연합회 경영공시의 원화대출금 합계로 계산했습니다. 국민은행은 사모사채를 포함하는 등 위 FISIS 통계와 집계 범위가 다릅니다.</p>
    <p class="rr-source">은행명 선택 → 2026년 일반현황 → 만기별 원화대출금. 합계와 순증은 억 원 단위 원자료로 계산한 뒤 반올림했습니다.</p>
  </details>`;
}

function renderMajorLoans(major, url, disclosures) {
  const {series, prior, half, june} = major;
  const first = series.stock[0][1];
  return `<figure class="rr-data-figure rr-major" id="rr-major-loans">
    <figcaption>
      <div>
        <h3>국민·신한·하나·우리은행 원화대출</h3>
        <p>기업계는 소호(개인사업자)와 법인의 합입니다. 비중은 가계와 기업을 합친 금액 기준입니다.</p>
      </div>
      <div class="rr-major-switch" role="group" aria-label="4대 은행 대출 집계 기준">
        ${bankPeriods.map(([key,label]) => `<button type="button" data-loan-period="${key}" aria-pressed="${key==='half'}" aria-controls="rr-major-${key}">${label}</button>`).join('')}
      </div>
    </figcaption>
    ${bankPeriods.map(([key])=>renderMajorSeries(key,series[key])).join('')}
    <div class="rr-major-stock" id="rr-major-june">
      <h4>2026년 6월 말 세 항목 잔액 <strong>${wonAmount(june.total)}</strong></h4>
      <div class="rr-balance-bar" aria-hidden="true">${bankCategories.map(([k])=>`<span class="rr-major-${k}" style="flex:${june[k]/june.total}"></span>`).join('')}</div>
      <dl>${bankCategories.map(([k,label])=>`<div class="rr-major-${k}"><dt>${label} <span>${loanShare(june,k)}</span></dt><dd>${wonAmount(june[k])}</dd></div>`).join('')}</dl>
      <p>세 항목 중 법인 잔액 비중은 2020년 말 ${loanShare(first,'corporate')}에서 2026년 6월 말 ${loanShare(june,'corporate')}로 높아졌습니다.</p>
      <p>공공·기타 ${wonAmount(june.other)}을 포함한 <b>전체 원화대출은 ${wonAmount(june.krwTotal)}</b>입니다.</p>
    </div>
    ${renderBankDisclosure(disclosures)}
    ${renderMajorBreakdown(major,url)}
    <details class="rr-disclosure" id="rr-credit-impact">
      <summary>대기업대출이 늘면 발행어음 운용에는 어떤 영향이 있을까?</summary>
      <aside class="rr-chart-interpret rr-credit-read">
        <dl>${[['mortgage','주택담보대출'],['large','대기업대출']].map(([k,label]) => `<div><dt>${label} 순증</dt>
          <dd><span>2025년 상반기 <b>${signed(toTril(prior[k]))}조</b></span><span aria-hidden="true">→</span><span>2026년 상반기 <b>${signed(toTril(half[k]))}조</b></span></dd></div>`).join('')}</dl>
        <p>정부는 시중 자금이 기업으로 흘러가도록 은행의 생산적 금융을 유도하고, 발행어음·IMA 사업자에게 모험자본 공급 의무를 부과합니다. 은행이 우량 기업에 대출을 늘리면 같은 기업에 발행어음 자금을 운용하는 증권사는 가산금리를 낮춰야 할 수 있습니다.</p>
        <p class="rr-source">2024년 상반기 법인대출 순증(${wonAmount(series.half.find(([year]) => year === '2024')[1].corporate)})도 컸습니다. 정책의 영향을 파악하려면 기업의 차입 수요 변화도 봐야 합니다. ${sourceLink('https://www.fsc.go.kr/no010101/85432','금융위 가계부채 관리')} · ${sourceLink('https://www.fsc.go.kr/no010101/85692','생산적 금융과 모험자본')}</p>
      </aside>
    </details>
  </figure>`;
}

function renderHouseholdLenders({householdByLender,loanMarket}) {
  const levels = Object.fromEntries(householdByLender.balances.map(r=>[r.month,r]));
  const stock = month => {
    const row = levels[month];
    const total = row.household ?? loanMarket.balances.find(r=>r.month===month).household;
    return {bank:row.depositBank, nonBank:row.nonBankDeposit, other:total-row.depositBank-row.nonBankDeposit,
      cooperative:row.cooperative, savings:row.savingsBank, total};
  };
  const change = (start,end) => {
    const a = stock(start), b = stock(end);
    return Object.fromEntries(Object.keys(a).map(k=>[k, b[k]-a[k]]));
  };
  const prior = change('202506','202509'), current = change('202606','202609');
  const half = change('202512','202606'), prevHalf = change('202412','202506');
  const june = stock('202606'), september = stock('202609');
  const lenders = [['bank','예금은행'],['nonBank','비은행예금취급기관'],['other','기타금융기관 등']];
  const max = Math.max(0,...lenders.flatMap(([k])=>[prior[k],current[k]]));
  const min = Math.min(0,...lenders.flatMap(([k])=>[prior[k],current[k]]));
  const scale = v => 100*v/(max-min || 1);
  return `<figure class="rr-data-figure rr-lender" id="rr-household-lenders">
    <figcaption><h3 tabindex="-1">가계 대출 수요는 비은행권으로 옮겨갔을까?</h3>
      <p>한국은행 가계신용 · 각 연도 3분기 순증(7~9월) · 조 원</p>
    </figcaption>
    <div class="rr-lender-grid" style="--axis:${scale(-min)}%">
      ${lenders.map(([k,label])=>`<div><h4>${label}</h4>${[prior,current].map((r,i) =>
        `<div class="rr-lender-pair"><span>${2025+i}년</span><span class="rr-major-axis" aria-hidden="true"><i style="left:${scale(Math.min(r[k],0)-min)}%;width:${scale(Math.abs(r[k]))}%"></i></span><b>${signed(r[k])}</b></div>`).join('')}</div>`).join('')}
    </div>
    <p class="rr-figure-note">9월 말 전 금융권 가계대출은 <b>${loanAmount(september.total)}</b>입니다. 이 중 주택관련대출은 ${loanAmount(levels['202609'].housing)}입니다.</p>
    <p class="rr-figure-note">비은행예금취급기관은 상반기 ${signed(half.nonBank)}조 원에서 3분기 <b>${signed(current.nonBank)}조 원</b>으로 돌아섰습니다. 차주 이동 가능성을 확인하려면 같은 차주의 은행·비은행 대출 내역을 대조해야 합니다.</p>
    <details class="rr-disclosure rr-loan-scope" id="rr-lender-table">
      <summary>업권별 상반기·3분기 순증과 6월·9월 말 잔액 보기</summary>
      <div class="table-wrap"><table class="data-table">
        <caption>가계대출 · 조 원</caption>
        <thead><tr><th scope="col">구분</th><th scope="col">2025년 상반기</th><th scope="col">2026년 상반기</th><th scope="col">6월 말 잔액</th><th scope="col">2025년 3분기</th><th scope="col">2026년 3분기</th><th scope="col">9월 말 잔액</th></tr></thead>
        <tbody>${[...lenders,['total','전 금융권'],['cooperative','비은행 중 상호금융'],['savings','비은행 중 저축은행']].map(([k,label]) =>
          `<tr><th scope="row">${label}</th><td>${signed(prevHalf[k])}</td><td>${signed(half[k])}</td><td>${fmt(june[k],1)}</td><td>${signed(prior[k])}</td><td>${signed(current[k])}</td><td>${fmt(september[k],1)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p>잔액은 2026년 기준입니다. 상호금융과 저축은행은 비은행예금취급기관에 포함됩니다. 기타금융기관 등은 전체에서 예금은행과 비은행예금취급기관을 뺀 금액입니다.</p>
    </details>
    <p class="rr-source">${sourceLink(loanMarket.sources.household,'한국은행 가계신용 통계편 표 1·2')} · 여기서 예금은행은 4대 은행보다 범위가 넓고, 주택금융공사에 넘긴 대출은 제외합니다. 기타금융기관 등에는 정책모기지 유동화분도 들어갑니다.</p>
  </figure>`;
}

function lendingByScope({ loanMarket, bankLoans, majorBankLoans }) {
  const { balances, banking, sohoEstimate } = loanMarket;
  const levels = Object.fromEntries(balances.map(r => [r.month, r]));
  const change = (start, end, years = 1) => loanTotal({
    household: (levels[end].household - levels[start].household) / years,
    business: (levels[end].business - levels[start].business) / years
  });
  const national = {
    label:'전 금융권', june:loanTotal(levels['202606']), half:change('202512','202606'),
    prior:change('202412','202506'), housing:levels['202606'].housing,
    soho:sohoEstimate['202606'], sohoChange:sohoEstimate['202606'] - sohoEstimate['202512'],
    annual:[2021,2022,2023,2024,2025].map(y => [y+'년',change((y-1)+'12', y+'12')]),
    average:change('202012','202512',5)
  };
  const split = ({household,business,soho}) => ({
    ...loanTotal({household,business}), soho, corporate:business - soho
  });
  const banks = {label:'은행권', june:split(banking.june), half:split(banking.half)};
  const sample = bankLending(bankLoans);
  const trillions = r => split({household:r.household/1e12, business:r.business/1e12, soho:r.soho/1e12});
  const twelve = {label:'시중·지방은행 12곳', june:trillions(sample.june), half:trillions(sample.half)};
  const major = majorBankLending(majorBankLoans);
  const four = {label:major.label, june:trillions(major.june), half:trillions(major.half)};
  return {national, banks, twelve, sample, four, major};
}

function renderLoanFlow({prior, half}) {
  const max = Math.max(prior.total, half.total);
  const bar = (label, row) => `<div class="rr-flow-year">
    <div><b>${label}</b><span>합계 <b>${signed(row.total)}조 원</b></span></div>
    <div class="rr-flow-track">
      <div style="width:${row.total / max * 100}%">
        <span class="rr-loan-household" style="flex:${row.household}"><span class="sr-only">가계 </span>${signed(row.household)}</span>
        <span class="rr-loan-business" style="flex:${row.business}"><span class="sr-only">기업 </span>${signed(row.business)}</span>
      </div>
    </div>
  </div>`;
  return `<figure class="rr-flow-chart" id="rr-loan-growth">
    <figcaption>전 금융권 대출 잔액 순증 <span>각 연도 1~6월 · 조 원</span></figcaption>
    <div class="rr-flow-key"><span class="rr-loan-household">가계</span><span class="rr-loan-business">기업(개인사업자 포함)</span></div>
    ${bar('2025년 상반기', prior)}
    ${bar('2026년 상반기', half)}
    <p>기업대출 순증액은 전년 동기보다 <b>${loanAmount(half.business - prior.business)}</b> 늘었습니다. 전체 순증에서 차지하는 비중은 <b>${loanShare(prior,'business')} → ${loanShare(half,'business')}</b>로 높아졌습니다.</p>
  </figure>`;
}

function renderLoanBalances(evidence, loans) {
  const {sources} = evidence.loanMarket;
  const {june, housing, soho, sohoChange} = loans.national;
  return `<details class="rr-disclosure rr-loan-balances" id="rr-loan-balances">
    <summary>전 금융권 대출 잔액 보기 · 6월 말 합계와 9·11월 은행권 잔액</summary>
    <figure aria-labelledby="rr-balances-label">
      <figcaption id="rr-balances-label">2026년 6월 말 가계대출과 기업대출을 더하면 <strong>약 ${loanAmount(june.total)}</strong></figcaption>
      <div class="rr-balance-bar" aria-hidden="true"><span class="rr-loan-household" style="flex:${june.household}"></span><span class="rr-loan-business" style="flex:${june.business}"></span></div>
      <dl>
        <div class="rr-loan-household"><dt>가계대출 <span>${loanShare(june,'household')}</span></dt>
          <dd>${loanAmount(june.household)}</dd>
          <dd>이 중 주택관련대출 <b>${loanAmount(housing)}</b></dd>
          <dd>주택관련대출은 개별 주택담보대출, 전세자금대출, 집단대출을 합한 금액입니다. 가계대출에서 판매신용은 제외합니다.</dd>
        </div>
        <div class="rr-loan-business"><dt>기업대출 <span>${loanShare(june,'business')}</span></dt>
          <dd>${loanAmount(june.business)}</dd>
          <dd>소호(개인사업자) 별도 추정 <b>${loanAmount(soho)}</b> · 상반기 ${signed(sohoChange)}조 원</dd>
          <dd>기업대출은 개인사업자를 포함하고 금융·보험업은 제외합니다. 소호는 가계부채DB 추정치여서 더하거나 빼지 않습니다.</dd>
        </div>
      </dl>
      <p class="rr-source">가계신용과 금융기관 업무보고서의 대출 잔액을 더한 비교용 합계입니다. 가계대출은 한국은행이 11월에 수정한 6월 말 잔액입니다.</p>
      <p class="rr-source">한국은행 · ${sourceLink(sources.household,'가계신용 통계편 표 1')} · ${sourceLink(sources.september,'9월 금융안정 상황 그림 9 및 참고 1')}</p>
    </figure>
    <div class="table-wrap"><table class="data-table" id="rr-bok-bank-lending">
      <caption>은행권 대출 잔액 · 한국은행 금융시장 동향 · 조 원</caption>
      <thead><tr><th scope="col">2026년</th><th scope="col">가계</th><th scope="col">기업 전체</th><th scope="col">기업 중 개인사업자</th></tr></thead>
      <tbody>${[['6월 말','june','banks'],['9월 말','september','banksSep'],['11월 말','november','banksNov']].map(([label,key,ref])=>{
        const row=evidence.loanMarket.banking[key];
        return `<tr><th scope="row">${sourceLink(sources[ref],label+' ↗')}</th><td>${fmt(row.household,1)}</td><td>${fmt(row.business,1)}</td><td>${fmt(row.soho,1)}</td></tr>`;
      }).join('')}</tbody>
    </table></div>
    <p class="rr-source">은행권 가계대출에는 양도한 정책모기지를 포함합니다. 위 전 금융권 가계·기업 합계는 두 통계의 공통 기준일인 6월 말로 맞췄습니다.</p>
    ${renderLoanFlow(loans.national)}
    ${renderLoanScopes(evidence, loans)}
    ${renderLoanHistory(evidence.loanMarket, loans)}
  </details>`;
}

function renderLoanScopes({loanMarket, bankLoans}, {national,banks,twelve,four}) {
  const rows = [national,banks,twelve,four];
  const table = (period,caption,keys,labels,shareKey,list) => `<div class="table-wrap"><table class="data-table">
    <caption>${caption} · 조 원</caption>
    <thead><tr><th scope="col">범위</th>${labels.map(label=>`<th scope="col">${label}</th>`).join('')}<th scope="col">${shareKey==='corporate'?'법인':'기업'} 비중</th></tr></thead>
    <tbody>${list.map(scope => {
      const row = scope[period];
      return `<tr><th scope="row">${scope.label}</th>${keys.map(key=>`<td class="rr-num">${period==='june' ? fmt(row[key],1) : signed(row[key])}</td>`).join('')}<td class="rr-num"><b>${loanShare(row,shareKey)}</b></td></tr>`;
    }).join('')}</tbody>
  </table></div>`;
  const all = period => table(period, period==='june'?'6월 말 잔액':'상반기 순증',
    ['household','business','total'], ['가계','기업(소호 포함)','합계'], 'business', rows);
  const bank = period => table(period, period==='june'?'6월 말 잔액 · 소호와 법인 구분':'상반기 순증 · 소호와 법인 구분',
    ['household','soho','corporate'], ['가계','소호','법인(개인사업자 제외)'], 'corporate', [banks,twelve,four]);
  return `<details class="rr-disclosure rr-loan-scope" id="rr-loan-scope">
    <summary>전 금융권과 은행권 비교 · 소호와 법인을 나눠 보기</summary>
    <p>2026년 6월 말 기준입니다. 각 행의 기관과 대출 범위가 달라서 행끼리 더하거나 빼지 않습니다. 기업·법인 비중은 각 행에서 가계와 기업을 합친 잔액 또는 순증액을 기준으로 계산합니다.</p>
    ${all('june')}${all('half')}
    <p><b>은행권에서 소호를 분리하면</b> 상반기 순증 중 법인 비중은 은행권 ${loanShare(banks.half,'corporate')}, 시중·지방은행 12곳 ${loanShare(twelve.half,'corporate')}, 4대 은행 ${loanShare(four.half,'corporate')}입니다.</p>
    ${bank('june')}${bank('half')}
    <p class="rr-source">${sourceLink(loanMarket.sources.banks,'한국은행 6월 금융시장 동향')} · 은행 가계대출에는 양도한 정책모기지가 포함됩니다. 원화 기업대출에서 금융업 대출과 일부 정책자금은 제외합니다. 법인 금액은 기업에서 소호를 뺐습니다.</p>
    <p class="rr-source">${sourceLink(bankLoans.url,'금융감독원 FISIS')} · ${bankLoans.table} 원화대출금, 시중 7곳과 지방 5곳을 합친 12곳과 그중 4곳을 비교합니다. 인터넷전문은행·특수은행과 공공·기타 대출은 제외합니다.</p>
  </details>`;
}

function renderLoanChanges({ annual, average, half }) {
  const row = (label, data, kind = '') => `<tr${kind ? ` class="${kind}"` : ''}><th scope="row">${label}</th>${
    ['total','household','soho','corporate','large'].map(key => {
      const value = signed(data[key] / 1e12, 1) + '조';
      return `<td class="rr-num${kind === 'rr-row-warn' && ['corporate','large'].includes(key) ? ' rr-red' : ''}">${kind
        ? `<b>${value}</b><br><small>(${key === 'total' ? '100%' : loanShare(data,key)})</small>` : value}</td>`;
    }).join('')}</tr>`;
  return annual.map(({year, changes}) => row(year + '년', changes)).join('') +
    row('이전 5년 연평균', average, 'rr-loan-average') + row('2026.1H 잔액 순증', half, 'rr-row-warn');
}

function renderLoanHistory({sources}, {national, sample}) {
  const rows = [...national.annual, ['5년 연평균', national.average], ['2025년 상반기', national.prior], ['2026년 상반기', national.half]];
  return `<details class="rr-disclosure rr-loan-scope">
    <summary>2021년부터 연도별 대출 순증과 산정 근거 보기</summary>
    <div class="table-wrap"><table class="data-table">
      <caption>전 금융권 · 조 원</caption>
      <thead><tr><th scope="col">기간</th><th scope="col">가계</th><th scope="col">기업(소호 포함)</th><th scope="col">합계</th></tr></thead>
      <tbody>${rows.map(([label,row]) => `<tr><th scope="row">${label}</th>${['household','business','total'].map(k=>`<td class="rr-num">${signed(row[k])}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
    <p class="rr-source">순증은 기말 잔액에서 전년 말 잔액을 뺀 값입니다. 5년 연평균은 2021~2025년 기준입니다. 합계와 비중은 표시 전 수치로 계산합니다.</p>
    <p class="rr-source">가계 · ${sourceLink(sources.historical,'e-나라지표 가계신용 동향')}(2020~2022년 말) · ${sourceLink(sources.household,'가계신용 통계편')}(2023년 말 이후)</p>
    <p class="rr-source">기업 · 일반은행, 특수은행, 외은지점과 비은행(저축은행·상호금융·보험·여전사) 기준입니다. 2025년 6월까지는 업권별 반올림 금액을 더했습니다. ${sourceLink(sources.financialStability2024,'2024년 6월 Ⅰ-1-10')} · ${sourceLink(sources.financialStability,'2026년 6월 Ⅰ-1-7')} · 이후 금융안정 상황 그림 9의 총액을 썼습니다. ${sourceLink(sources.march,'2026년 3월')} · ${sourceLink(sources.september,'9월')}</p>
    <div class="table-wrap"><table class="data-table">
      <caption>시중·지방은행 12곳 원화대출 · FISIS SA047</caption>
      <thead><tr><th scope="col">기간</th><th scope="col">합계</th><th scope="col">가계</th><th scope="col">소호</th><th scope="col">법인</th><th scope="col">법인 중 대기업</th></tr></thead>
      <tbody>${renderLoanChanges(sample)}</tbody>
    </table></div>
  </details>`;
}

// Compare the same KTB tenor on two dates. This is a change in market yields.
function renderPortfolioTurnover({ first, latest }) {
  const bp = Math.round((latest.yieldPct - first.yieldPct) * 100);
  const y1 = bp === 0 ? 124 : bp > 0 ? 180 : 68, y2 = 248 - y1;
  const date = quote => quote.date.replaceAll('-', '.');
  const yieldLabel = quote => fmt(quote.yieldPct,3) + '%';
  const point = (quote, label, x, y, color) => `<g text-anchor="middle" fill="${color}">
    <circle cx="${x}" cy="${y}" r="12" fill-opacity=".12"/>
    <circle cx="${x}" cy="${y}" r="6" stroke="white" stroke-width="2"/>
    <text x="${x}" y="${y-30}" font-size="27" font-weight="800">${yieldLabel(quote)}</text>
    <text x="${x}" y="237" font-weight="700">${label}</text>
    <text x="${x}" y="259" font-size="15" fill="#516980">${date(quote)}</text>
  </g>`;
  return `<article class="rr-decision rr-rollover" aria-labelledby="rr-rollover-title">
    <header>
      <span>① 자산 교체·확대</span>
      <h3 id="rr-rollover-title">시장성 채권으로 평균 운용금리를 높인다</h3>
      <p>금리 급등기에는 매입이 비교적 쉬운 시장성 채권을 활용해 높아진 금리로 빠르게 재투자할 수 있습니다.</p>
    </header>
    <figure>
      <figcaption>국고채 3년물 금리 <span>연 · 최종호가수익률</span></figcaption>
      <svg id="rr-reinvestment-path" viewBox="0 0 400 270" role="img" aria-labelledby="rr-reinvestment-title rr-reinvestment-desc" font-family="inherit" font-size="16">
        <title id="rr-reinvestment-title">국고채 3년물 금리 변화 ${signed(bp,0)}bp</title>
        <desc id="rr-reinvestment-desc">${date(first)} 연 ${yieldLabel(first)}, ${date(latest)} 연 ${yieldLabel(latest)}. 두 거래일의 금리를 비교합니다.</desc>
        <path d="M14 212H386" stroke="#cddbe9" stroke-width="1.5"/>
        <path d="M72 212V${y1}H328M328 ${y2}V212" fill="none" stroke="#b6cadf" stroke-dasharray="4 4" stroke-width="1.5"/>
        <path d="M72 ${y1}L328 ${y2}" stroke="#07559b" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(200 ${bp >= 0 ? 68 : 179})">
          <rect x="-58" y="-24" width="116" height="46" rx="23" fill="#004ea2"/>
          <text text-anchor="middle" y="7" fill="white" font-size="24" font-weight="800">${signed(bp,0)}bp</text>
        </g>
        ${point(first, '연초', 72, y1, '#526d88')}
        ${point(latest, '최근', 328, y2, '#004ea2')}
      </svg>
      <div class="rr-choice-result rr-bond-action">
        <div><strong>만기 회수금·신규 자금</strong><span aria-hidden="true">→</span><b>시장성 채권 매입</b></div>
        <p>교체할 때는 만기 여신 금리보다, 추가 매입할 때는 기존 평균보다 수익률이 높아야 합니다.</p>
      </div>
    </figure>
    <details class="rr-disclosure">
      <summary>국고채 금리 출처와 매입 시 점검 사항</summary>
      <p>${sourceLink(first.url,'연합뉴스 ' + date(first))} · ${sourceLink(latest.url,'연합뉴스 ' + date(latest))}</p>
      <p>두 시점의 금리 차이는 시장금리 변화를 보여줍니다. 실제 평균 운용금리 변화는 매입 수익률과 교체·추가 매입 비중에 달려 있습니다.</p>
      <p>순이자마진(NIM)은 조달비도 함께 반영합니다. 매입 전에는 듀레이션과 신용위험, 매각 유동성을 확인합니다.</p>
    </details>
  </article>`;
}

function renderPromotionChoice(m) {
  return `<article class="rr-decision rr-promo-choice" aria-labelledby="rr-promo-choice-title">
    <header>
      <span>② 발행 확대 속도 조절</span>
      <h3 id="rr-promo-choice-title">타사 특판에 맞춰 금리를 올리지 않는다</h3>
      <p>기존 만기분은 일반금리로 차환하고, 잔액을 늘리기 위한 고금리 특판은 건너뜁니다.</p>
    </header>
    <figure>
      <figcaption>같은 만기의 발행어음 금리 <span>개념도</span></figcaption>
      <svg id="rr-promo-path" viewBox="0 0 400 270" role="img" aria-labelledby="rr-promo-path-title rr-promo-path-desc" font-family="inherit" font-size="16" fill="#223e59">
        <title id="rr-promo-path-title">경쟁사 특판 기간에도 당사 일반금리를 유지하는 예시</title>
        <desc id="rr-promo-path-desc">다른 조건은 같다고 가정합니다. 경쟁사는 한시적으로 특판금리를 제시하고 당사는 일반금리를 유지합니다. 같은 금액을 조달할 때 추가 금리 부담을 피할 수 있지만 모집액은 줄 수 있습니다.</desc>
        <rect x="116" y="30" width="176" height="198" rx="7" fill="#fff6e8"/>
        <g fill="#516981" font-size="15" text-anchor="middle">
          <text x="65" y="19">특판 전</text><text x="204" y="19" fill="#995006" font-weight="700">특판 기간</text><text x="348" y="19">종료 후</text>
        </g>
        <path d="M16 43V227H391M11 49 16 43 21 49M385 222 391 227 385 232" fill="none" stroke="#b0c0d1" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>
        <g font-size="15" fill="#516981"><text x="29" y="54">금리</text><text x="389" y="252" text-anchor="end">시점</text></g>
        <rect x="116" y="82" width="176" height="96" fill="#fde6be"/>
        <path d="M28 178H116V82H292V178H384" fill="none" stroke="#c76808" stroke-width="3.5" stroke-dasharray="7 5"/>
        <text x="204" y="66" text-anchor="middle" font-weight="700" fill="#974900">타사 특판금리</text>
        <path d="M137 94V166M132 99l5-5 5 5M132 161l5 5 5-5" fill="none" stroke="#a2570c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <g font-weight="700" fill="#8b4604" text-anchor="middle"><text x="218" y="136">특판 가산금리</text></g>
        <path d="M28 178H384" stroke="#07559b" stroke-width="4" stroke-linecap="round"/>
        <g stroke-width="3" stroke="#07559b" fill="#fff"><circle cx="116" cy="178" r="5"/><circle cx="292" cy="178" r="5"/></g>
        <text x="204" y="208" text-anchor="middle" fill="#004b8a" font-weight="700">당사 일반금리 유지</text>
      </svg>
      <div class="rr-choice-result">
        <div><strong>발행 계획</strong><b>순증 속도 조절</b></div>
        <dl class="rr-funding-actions">
          <div><dt>만기 도래분</dt><dd>일반금리 차환</dd></div>
          <div><dt>추가 모집</dt><dd>특판 미참여</dd></div>
        </dl>
      </div>
    </figure>
    <details class="rr-disclosure">
      <summary>발행 여력과 차환 시 점검 항목</summary>
      <p>2026년 9월 말 당사 발행어음 잔액은 ${fmt(m.kisNoteTril,2)}조 원, 발행한도는 ${fmt(m.kisCapTril,2)}조 원으로 한도의 ${fmt(m.kisUsagePct,1)}%를 사용했습니다.</p>
      <p>그림은 시장금리와 만기가 같을 때 특판 가산금리만 비교한 예시입니다. 일반금리를 유지하면 신규 유입과 재예치가 줄 수 있습니다. 만기 상환에 필요한 현금과 대체 조달 비용을 먼저 확인합니다.</p>
      <p>발행 순증을 늦추면 추가 운용자산과 향후 차환 물량도 줄어듭니다. 기존 잔액은 만기별 상환·차환 계획에 따라 관리합니다.</p>
    </details>
  </article>`;
}


export function renderRateResponseReport(D) {
  const evidence = D.rateResponseEvidence;
  const loans = lendingByScope(evidence);
  const m = deriveMarketGroups(D);
  const sim = computeRateResponseSim();

  const stepTitles = [
    '01 세 가지 선택지',
    '02 금리·조달비',
    '03 수신 경쟁',
    '04 은행 대출',
    '05 운용·총량',
    '06 조달비 절감',
    '07 현금성자산',
    '08 인출 대응',
    '09 전제·원자료'
  ];

  return `<div class="rr-page" id="rate-response-report">
    ${reportNavigation(stepTitles)}

    <section class="rr-hero">
      <div class="rr-hero-eyebrow">한국투자증권 · 2027년 상반기 리스크점검</div>
      <h1>금리 환경에 따른 발행어음 대응</h1>
      ${riskByline('rate-env-response')}
    </section>
    <figure id="rr-rate-overview" class="rr-overview" aria-labelledby="rr-overview-caption">
      <figcaption id="rr-overview-caption" class="sr-only">발행어음 마진을 압박하는 두 요인과 세 가지 대응</figcaption>
      <div class="rr-overview-flow">
        <ul class="rr-overview-drivers" aria-label="금리와 기업여신 여건">
          <li>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M5 6V41H44" opacity=".55"/>
              <path d="M10 35Q23 23 43 15" stroke-dasharray="3 5" opacity=".75"/>
              <path d="M10 18Q24 13 43 11M12 29V20m-4 4 4-4 4 4"/>
            </svg>
            <div><strong>금리곡선 평탄화</strong><span>단기금리가 더 빠르게 상승</span></div>
          </li>
          <li>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M5 41H43M9 40V12L26 6V40M26 18H39V40M15 17H19M15 24H19M15 31H19M32 24H33M32 31H33"/>
            </svg>
            <div><strong>기업대출 경쟁 심화</strong><span>기업여신 가산금리 하락</span></div>
          </li>
        </ul>
        <svg class="rr-overview-wire" viewBox="0 0 56 200" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 50C30 50 18 100 42 100H52M0 150C30 150 18 100 42 100M45 94L52 100 45 106"/>
        </svg>
        <div class="rr-overview-margin">
          <strong>순이자마진(NIM) <em>축소 압력</em></strong>
          <svg viewBox="0 0 276 134" role="img" aria-label="개념도. 조달금리가 운용금리보다 더 빠르게 오르면서 두 금리의 차이가 좁아집니다.">
            <path d="M14 37L255 18V44L14 105Z" fill="#6ab6fb" opacity=".16"/>
            <path d="M14 37L255 18" stroke="#8cd5ff"/>
            <path d="M14 105L255 44" stroke="#ffbf61"/>
            <path class="rr-gap-marks" d="M14 46V96M10 51L14 46 18 51M10 91L14 96 18 91M255 24V38M252 27L255 24 258 27M252 35L255 38 258 35" stroke="#bcd3e8"/>
            <circle cx="14" cy="37" r="4" fill="#8cd5ff"/><circle cx="255" cy="18" r="4" fill="#8cd5ff"/>
            <circle cx="14" cy="105" r="4" fill="#ffbf61"/><circle cx="255" cy="44" r="4" fill="#ffbf61"/>
            <text x="10" y="23" fill="#a2deff">운용금리</text>
            <text x="10" y="128" fill="#ffd38e">조달금리</text>
          </svg>
        </div>
        <svg class="rr-overview-wire" viewBox="0 0 56 200" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 100H52M0 100C30 100 16 33 44 33H52M0 100C30 100 16 167 44 167H52M45 27L52 33 45 39M45 94L52 100 45 106M45 161L52 167 45 173"/>
        </svg>
        <ol class="rr-overview-choices" aria-label="마진 압박에 대응하는 세 가지 선택지">
          <li>
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 11H28L22 5M28 21H4L10 27"/></svg>
            운용자산 교체
          </li>
          <li>
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 9H17M23 9H28M4 23H9M15 23H28"/><circle cx="20" cy="9" r="3"/><circle cx="12" cy="23" r="3"/></svg>
            외형 확대 속도 조절
          </li>
          <li>
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 4C10 9 4 14 4 19a8 8 0 0 0 16 0C20 14 14 9 12 4ZM24 15V4M20 8L24 4 28 8"/></svg>
            수시물 비중 확대
          </li>
        </ol>
      </div>
      <details class="rr-disclosure rr-overview-sources">
        <summary>금리·기업대출 경쟁의 배경과 정책 근거</summary>
        <dl class="rr-overview-factors">
          <div><dt>단기금리 상승</dt>
            <dd>전쟁으로 에너지·물류비가 오르고 반도체 호황으로 2026~2027년 경기가 강하면, 한국은행이 매파적 기조를 이어갈 것이란 기대가 단기금리를 밀어 올립니다.</dd></div>
          <div><dt>장기금리 상승 제한</dt>
            <dd>반도체 호황의 지속 여부는 불확실합니다. 중장기 물가가 안정될 것이란 기대까지 더해지면 장기금리는 단기금리만큼 오르기 어렵습니다.</dd></div>
          <div><dt>가계대출 억제 · 기업금융 확대</dt>
            <dd>주택담보대출 위험가중치 하한이 높아지면 은행은 같은 대출에도 자본을 더 써야 합니다. 생산적 금융 정책은 은행의 기업대출 확대를 유도하고, 발행어음·IMA 사업자에게는 모험자본 공급 의무를 부과합니다.</dd></div>
          <div><dt>저리 지원 · 운용 경쟁 심화</dt>
            <dd>국민성장펀드의 저리대출은 지원 대상 기업의 이자 부담을 덜어줍니다. 은행·증권사가 같은 우량 기업을 두고 경쟁하면 신규 여신의 가산금리도 낮아집니다.</dd></div>
        </dl>
        <ul>
          <li><a href="https://www.fsc.go.kr/no010101/85432" target="_blank" rel="noopener">가계부채 관리와 은행 주택담보대출 위험가중치 하한 상향</a></li>
          <li><a href="https://www.fsc.go.kr/no010101/85692" target="_blank" rel="noopener">생산적 금융 전환과 종합금융투자사업자의 모험자본 공급 의무</a></li>
          <li><a href="https://www.fsc.go.kr/no010101/88337" target="_blank" rel="noopener">국민성장펀드의 저리대출과 2027년 운용 방향</a></li>
        </ul>
      </details>
    </figure>
    <section class="panel rr-section" data-rr-panel="0" id="rr-sec-0">
      <div class="panel-head"><div><div class="eyebrow">STEP 01 · 대응 선택지</div><h2>무엇을 운용할지, 얼마나 조달할지, 어떤 만기로 받을지</h2></div><span class="badge">01 / 09</span></div>
      <div class="rr-grid3">
        <article class="rr-opt-card"><div><span class="rr-opt-kicker">선택지 ① · 자산 운용</span><h3>운용자산을 교체한다</h3><p>만기 회수금이나 매각대금으로 새 금리의 시장성 채권 등을 편입합니다.</p></div></article>
        <article class="rr-opt-card is-gold"><div><span class="rr-opt-kicker">선택지 ② · 발행 총량</span><h3>외형 확대 속도를 조절한다</h3><p>비싼 특판을 따라갈 때의 비용을 따져 발행 규모와 차환 시기를 결정합니다.</p></div></article>
        <article class="rr-opt-card is-teal"><div><span class="rr-opt-kicker">선택지 ③ · 조달 구성</span><h3>수시물 비중을 높인다</h3><p>만기가 돌아온 기간물을 수시물로 대체합니다. 고객이 바로 인출할 수 있는 금액도 함께 늘어납니다.</p></div></article>
      </div>
    </section>

    <!-- STEP 02 -->
    <section class="panel rr-section" data-rr-panel="1" id="rr-sec-1">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 02 · 거시 금리 환경 (한은 기준금리 3.25% &amp; 최근 4개 분기 명목 GDP)</div>
          <h2 tabindex="-1">단기 조달비가 먼저 오르면 운용마진은 얼마나 압박받을까?</h2>
        </div>
        <span class="badge amber">02 / 09</span>
      </div>
      <div class="rr-chart-pair">
        ${renderReportCurve(D)}
        ${renderReportGdp(evidence.gdp)}
      </div>
      ${renderGrowthScenario(evidence)}
      ${renderBacktest(D)}
      ${renderRatePaths()}
    </section>

    <!-- STEP 03: NEW 2027 MARKET SIZE FORECAST & COMPETITOR FUNDING WAR -->
    <section class="panel rr-section" data-rr-panel="2" id="rr-sec-2">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 03 · 수신 경쟁과 특판 금리</div>
          <h2>2026년 9월 말부터 2027년 말까지 15개월간 어음 순증의 ${fmt(m.late5SharePct, 1)}%를 후발 5사가 차지할 전망입니다</h2>
        </div>
        <span class="badge red">03 / 09</span>
      </div>
      ${renderReportMarket(D,m)}
      <aside class="rr-chart-interpret"><h3>사업자 확대가 만드는 추가 조달 압력</h3>
        <p>포털 전망을 달성하려면 후발·신규 5사가 15개월 동안 발행어음 잔액을 ${fmt(m.late5Delta)}조 원 늘려야 합니다. 같은 고객 자금을 두고 모집하면 경쟁사의 특판 금리가 만기 차환 금리에도 영향을 줄 수 있습니다.</p>
        <p>기존 CMA까지 금리를 올리면 비용이 적용되는 잔액도 커집니다. 연 10bp를 1,000억 원에 추가 지급하면 연 1억 원, 10조 원에 적용하면 연 100억 원입니다. STEP 06에서 적용 평잔을 바꿔 볼 수 있습니다.</p>
      </aside>
      ${renderSpecialOfferEvidence(D?.promissoryNoteSpecialOffers2026)}
      <details id="rr-pension" class="rr-disclosure"><summary>퇴직연금으로 수신 경로가 열릴 가능성은?</summary>
        <p>사업자별로 발행어음 편입이 확대되면 만기 자금의 재예치와 신규 고객 유치 경로가 넓어질 수 있습니다. 실제 편입 여부는 계좌 유형, 사업자의 상품 목록과 약관을 확인해야 합니다. 위 전망에는 연금 유입분을 별도로 가산하지 않았습니다.</p>
        <a href="?q=guide-pension-eligibility#questions">퇴직연금 편입 가능 여부 Q&amp;A</a>
      </details>
    </section>

    <!-- STEP 04: Four banks and household lending by institution -->
    <section class="panel rr-section" data-rr-panel="3" id="rr-sec-3">
      <div class="panel-head"><div>
        <div class="eyebrow">STEP 04 · 4대 은행과 기업여신 경쟁</div>
        <h2 tabindex="-1">4대 은행의 상반기 대출 순증 중 법인 비중 ${loanShare(loans.major.prior,'corporate')} → ${loanShare(loans.major.half,'corporate')}</h2>
      </div><span class="badge blue">04 / 09</span></div>
      <p class="rr-major-lead">2025년 상반기와 2026년 상반기를 비교하면 가계대출 순증은 <b>${wonAmount(loans.major.prior.household)}에서 ${wonAmount(loans.major.half.household)}</b>으로 줄고, 법인대출 순증은 <b>${wonAmount(loans.major.prior.corporate)}에서 ${wonAmount(loans.major.half.corporate)}</b>으로 늘었습니다.</p>
      ${renderMajorLoans(loans.major,evidence.bankLoans.url,evidence.bankDisclosure202609)}
      ${renderHouseholdLenders(evidence)}
      ${renderLoanBalances(evidence,loans)}
      ${renderGrowthFundLoan(D?.nationalGrowthFundP5Loan2026)}
    </section>

    <section class="panel rr-section" data-rr-panel="4" id="rr-sec-4">
      <div class="panel-head"><div><div class="eyebrow">STEP 05 · 운용과 발행 총량</div><h2 tabindex="-1">금리가 오를 때, 운용과 발행을 어떻게 바꿀까?</h2></div><span class="badge blue">05 / 09</span></div>
      <div class="rr-decisions">
        ${renderPortfolioTurnover(evidence.ktb3y)}
        ${renderPromotionChoice(m)}
      </div>
      <a class="vp-cross" href="#venture-plan">선택지 ②와 함께 보기 · 분기 말 수신과 모험자본 의무액</a>
    </section>

    <section class="panel rr-section" data-rr-panel="5" id="rr-sec-5">
      <div class="panel-head"><div><div class="eyebrow">STEP 06 · 선택지 ③의 조달 효과</div><h2 tabindex="-1">어떤 기간물을 수시물로 바꾸면 조달비가 줄어들까?</h2></div><span class="badge green">06 / 09</span></div>
      ${renderFundingMix(sim, D)}
      ${renderTermAnalysis(sim, D)}
      ${renderKisQuarterlyFunding(evidence.kisQuarterlyFunding)}
      <details class="rr-disclosure" id="rr-market-compare"><summary>선발 4사 기준으로 비교하기 · 만기 가중과 1년물</summary>
        <div class="rr-grid2">
          <article class="rr-inset"><h3>선발 4사 평균 · 2026년 11월 13일</h3>
            <div class="rr-quote-chart" role="img" aria-label="수시 2.80%, 3개월 3.15%, 6개월 3.55%, 1년 4.00%">
            ${[['수시',2.80],['3개월',3.15],['6개월',3.55],['1년',4.00]].map(([tenor,rate])=>`<div><span>${tenor}</span><i style="width:${rate/4*100}%"></i><b>${fmt(rate)}%</b></div>`).join('')}
            </div>
            <p>1~3개월 3.00%, 3~6개월 3.55%, 6~12개월 4.00%에 업권 만기 비중 9.6·16.7·20.0을 가중한 연 ${fmt(weightedTermRatePct)}%입니다. 비중은 2026년 1분기 업권 잔액에서 1개월 이하를 제외한 값입니다.</p>
            <p class="rr-source"><a href="#funding">단기 수익률곡선과 업권 만기 분포</a></p>
          </article>
          <article class="rr-inset" id="rr-demand-effect">${renderFundingEffect(sim)}</article>
        </div>
      </details>
    </section>
    <section class="panel rr-section" data-rr-panel="6" id="rr-sec-6">
      <div class="panel-head"><div><div class="eyebrow">STEP 07 · 선택지 ③의 유동성 기준과 운용 효과</div><h2 tabindex="-1">수시물의 10%를 유지하면서 외화자산을 얼마나 인정할 수 있을까?</h2></div><span class="badge green">07 / 09</span></div>
      ${renderBufferSnapshot()}
      <details class="rr-disclosure rr-funding-detail" id="rr-buffer-rules" open>
        <summary>수시물 10%와 원화 7%의 근거 · 법정 유동성 기준</summary>
        ${renderLiquidityBasis()}
      </details>
      ${bufferReportLink}
      <h3 class="rr-sim-title">외화국채를 인정하면 원화를 얼마나 더 운용할 수 있을까?</h3>
      <p>STEP 06과 같이 수시물 비중 ${RATE_RESPONSE_DEFAULTS.baseDemandPct}%에서 시작합니다. 조달이자와 현금 보유액이 어떻게 달라지는지 비교합니다.</p>
      <div class="rr-sim-controls" aria-label="발행어음 조달·운용 시뮬레이션 입력">
        <label>발행어음 잔액 <input type="number" id="rr-note-total" min="1" max="100" step="0.01" value="${sim.totalTril}">조 원</label>
        <label>목표 수시물 비중 <input type="number" id="rr-target-dem" min="${RATE_RESPONSE_DEFAULTS.baseDemandPct}" max="80" step="1" value="${sim.targetDem}">%</label>
        <label>외화국채 인정 비율 <input type="number" id="rr-fx-cap" min="0" max="3" step="0.1" value="${sim.fxCap}">%p</label>
        <label>운용자산과 현금의 수익률 차이 <input type="number" id="rr-fx-pickup" min="0" max="600" step="10" value="${sim.pickupBp}">bp</label>
        <button type="button" class="btn" id="rr-sim-reset" data-rr-reset>기본 예시 복원</button>
      </div>
      <div id="rr-sim-output">${renderSimSummaryHtml(sim,evidence.kisRetail)}</div>
      <details class="rr-disclosure"><summary>손익 가정과 외화국채 필요 시가</summary>
        <p>현금을 더 보유할 때 포기하는 수익과 그 돈을 운용해 얻는 수익에 같은 수익률 차이를 적용합니다. 조달이자는 기간물과 수시물의 금리 차이로 계산하며, STEP 06에서 우대금리를 입력하면 추가 이자를 차감합니다.</p>
        <p id="rr-haircut">${haircutText(sim)}</p>
        <p id="rr-year-compare">${yearComparison(sim)}</p>
        <p>1년간 평잔을 유지한 세전 금액입니다. 적용 기간이 반년이면 효과도 약 절반입니다. 시가 할인분 조달비용과 추가 담보비용이 있다면 따로 차감합니다.</p>
      </details>
    </section>
    <section class="panel rr-section" data-rr-panel="7" id="rr-sec-7">
      <div class="panel-head"><div><div class="eyebrow">STEP 08 · 인출 대응</div><h2 tabindex="-1">발행어음 수신이 하루에 최대 ${fundingAmount(-dailyFunding.decreases.largest)} 줄었습니다</h2></div><span class="badge green">08 / 09</span></div>
      ${renderDailyFunding()}
      <details class="rr-disclosure rr-funding-detail" id="rr-stress">
        <summary>수시물 확대 후 원화 지급 여력 계산하기 · STEP 07 손익 예시 연동</summary>
        <p>외화자산을 원화로 바꾸기 전까지 필요한 금액을 계산합니다. 기본 순유출률 ${RATE_RESPONSE_DEFAULTS.stressPct}%는 확대 후 수시물 잔액에 적용하는 가정입니다. 당사 실측치나 내부 한도를 뜻하지 않습니다.</p>
        <div class="rr-sim-controls">
          <label>누적 순유출률 <input type="number" id="rr-outflow" min="0" max="100" step="0.1" value="${sim.stressPct}">%</label>
          <button type="button" class="btn" data-rr-reset>기본 예시 복원</button>
        </div>
        <details class="rr-disclosure"><summary>다른 원화 지급재원과 안전여유 반영</summary>
          <div class="rr-sim-controls">
            <label>별도 지급재원 <input type="number" id="rr-other-krw" min="0" max="1000000" step="1" value="0">억 원</label>
            <label>안전여유 <input type="number" id="rr-safety" min="0" max="1000000" step="1" value="0">억 원</label>
          </div>
          <p>원화 완충자산과 중복되지 않고 인출 시점 전에 확실히 쓸 수 있는 자금만 더합니다. 증거금 등 유출액에 이미 포함한 항목은 안전여유에서 제외합니다.</p>
        </details>
        <div id="rr-stress-output">${renderStress(sim)}</div>
        <details class="rr-disclosure"><summary>잔여 원화와 인정 한도 계산 방법</summary>
          <p>잔여 원화 = 당일 원화 + 별도 지급재원 − 누적 순유출액 − 안전여유. 필요한 원화는 수시물의 최소 7%로 두며, 순유출과 안전여유의 합에서 별도 지급재원을 뺀 금액이 이보다 크면 그만큼 더 보유합니다.</p>
          <p>수시물의 10%에서 필요한 원화를 뺀 금액을 외화국채 인정 상한으로 둡니다. 하한은 0, 상한은 3%p입니다. 인정 가능 비중은 소수 둘째 자리까지 내림으로 표시합니다. 실제 인정액은 시가 할인 후 적격 국채 보유액으로도 제한합니다.</p>
        </details>
      </details>
      <details class="rr-disclosure rr-funding-detail" id="rr-settlement-checks">
        <summary>외화자산 인정 전에 확인할 지급재원과 결제 시점</summary>
        <div class="rr-steps-stack">
          <div class="rr-step-item"><div><small>당일 지급</small><strong>고객별 원화 인출</strong></div><p>최근 3~5년 일중·일별 최대 순유출과 상위 5개·10개 법인 고객의 잔액 집중도를 확인합니다. 분기 말·연말·세금 납부일의 동시 인출과 결제 마감 후 수요도 대조합니다.</p></div>
          <div class="rr-step-item is-teal"><div><small>후속 보충</small><strong>실제 원화 입금 시점</strong></div><p>담보로 제공하지 않은 유동성 높은 단기 외화국채에 한해 매각·레포·환전 경로를 검증합니다. 시차와 양국 휴일, 환헤지 증거금까지 반영해 T+1~2 영업일 안에 원화를 받을 수 있는지 확인합니다. 입금 전에는 당일 재원에서 제외합니다.</p></div>
          <div class="rr-step-item is-gold"><div><small>실행 조건</small><strong>한도 설정과 원화 복원</strong></div><p>스트레스 결과와 만기별 법정 유동성비율을 모두 확인한 후 인정 범위를 정합니다. 시범 운용 중 환전·결제 지연이나 인출 집중으로 지급 여력이 부족해지면 신규 인정을 중단하고 원화를 보충합니다.</p></div>
        </div>
        <p><b>리스크관리 제안</b> 현업은 우대금리와 유동성 비용을 제하고도 이익이 남는 만기부터 전환을 검토합니다. 리스크관리 부서는 수시물 확대 여부와 별개로 인출 기록과 원화 확보 시간을 검증한 뒤 적격 외화국채를 최대 3%p까지 인정하는 방안을 검토합니다.</p>
      </details>
      ${bufferReportLink}
    </section>
    <section class="panel rr-section" data-rr-panel="8" id="rr-sec-8">
      <div class="panel-head"><div><div class="eyebrow">STEP 09 · 전제와 원자료</div><h2>어떤 숫자를 실측했고, 어떤 숫자를 바꿔 볼 수 있나?</h2></div><span class="badge">09 / 09</span></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>구분</th><th>해석 기준</th><th>원자료</th></tr></thead><tbody>
        <tr><th scope="row">정책·성장</th><td>2026년 11월 26일 기준금리 3.25%. STEP 02의 명목 GDP는 분기 실적이며 한국은행의 2027년 전망은 연간 실질 GDP 성장률입니다.</td><td><a href="https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&amp;menuNo=200643" target="_blank" rel="noopener">한국은행 기준금리</a> · ${sourceLink(evidence.gdp.url,'2026년 3분기 국민소득')} · ${sourceLink(evidence.gdp.outlook.url,'한국은행 경제전망보고서')}</td></tr>
        <tr><th scope="row">국고채 수익률곡선</th><td>2·3분기 일평균과 ${evidence.ktb3y.latest.date} 종가 모두 금융투자협회 오후 최종호가 기준입니다.</td><td>${sourceLink(evidence.treasurySource.url,'한국은행 ECOS 817Y002')}</td></tr>
        <tr><th scope="row">과거 조달비</th><td>2026년 2분기까지 당사 발행어음 이자비용과 평균잔액으로 계산한 연환산 실효금리입니다. 기준금리 +30bp는 전망용 근사치입니다.</td><td><a href="#ib-funding">FISIS SF321·SF325 분기 원천표</a> · 한국은행 기준금리 변경 이력</td></tr>
        <tr><th scope="row">수신 경쟁</th><td>2026년 3분기 어음·IMA 합계 ${fmt(m.totalQ3,2)}조 원은 공시 잔액, 2027년 말 ${fmt(m.total27,1)}조 원과 후발 5사 발행어음 15개월 누적 순증 ${fmt(m.late5Delta,2)}조 원은 포털 전망입니다.</td><td><a href="#funding">수신 전망과 회사별 가정</a></td></tr>
        <tr><th scope="row">4대 은행 대출</th><td>국민·신한·하나·우리은행 가계(B)·소호(A20)·법인(A−A20)의 순증과 잔액입니다. 순증 비중은 세 항목 순증 합계 기준입니다. 전체 원화대출(D)은 공공·기타(C)도 포함합니다. 가계·소호·법인 분류는 6월 말까지입니다. 9월 말 총액과 3분기 순증은 은행 경영공시의 6월·9월 잔액으로 계산했습니다.</td><td>${sourceLink(evidence.bankLoans.url,'금감원 FISIS SA047')} · ${sourceLink('https://m.kfb.or.kr/publicdata/business_regular.php','은행연합회 경영공시')}</td></tr>
        <tr><th scope="row">업권별 가계대출</th><td>2025년과 2026년 3분기 순증을 비교하고 상반기와 분기 말 잔액을 구분합니다. 집계 자료는 차주의 이동 경로를 보여주지 않습니다.</td><td>${sourceLink(evidence.loanMarket.sources.household,'한국은행 가계신용 표 1·2')}</td></tr>
        <tr><th scope="row">전 금융권 대출</th><td>가계대출(판매신용 제외)과 기업대출(개인사업자 포함, 금융·보험업 제외). 상반기 순증은 6월 말과 전년 말 잔액의 차이입니다. 가계부채DB의 소호 추정치는 별도로 표시합니다.</td><td>${sourceLink(evidence.loanMarket.sources.household,'한국은행 가계신용')} · ${sourceLink(evidence.loanMarket.sources.march,'3월 금융안정 상황')} · ${sourceLink(evidence.loanMarket.sources.september,'9월 금융안정 상황')}</td></tr>
        <tr><th scope="row">은행권과 12개 은행</th><td>은행권은 6·9·11월 말, 12개 은행은 6월 말 기준입니다. 대상 은행과 포함하는 대출의 범위가 다릅니다.</td><td>${sourceLink(evidence.loanMarket.sources.banks,'한국은행 금융시장 동향')} · ${sourceLink(evidence.bankLoans.url,'FISIS SA047')}</td></tr>
        <tr><th scope="row">국고채 3년물</th><td>연초와 최근 거래일의 최종호가수익률을 비교합니다.</td><td>${[evidence.ktb3y.first,evidence.ktb3y.latest].map(q => sourceLink(q.url, '연합뉴스 ' + q.date)).join(' · ')}</td></tr>
        <tr><th scope="row">발행어음 만기 구성</th><td>3개월 이하는 2026년 3월 말 업권 전체 잔액 기준입니다. 수시물 비중은 발행어음형 CMA와 일반·법인 수시물로 추정했습니다.</td><td>금감원 국회 정무위원회 제출 자료 · 금융투자협회 CMA 통계</td></tr>
        <tr><th scope="row">당사 금리</th><td>개인 CMA·수시물과 약정물 비교입니다. 실제 고객별 차환금리와 전환 물량은 별도 확인합니다.</td><td>${sourceLink(evidence.kisRetail.url,'한국투자증권 12월 2일 적용 공지')}</td></tr>
        <tr><th scope="row">유동성 제도</th><td>은행 기타예금 지준율 7%, 당사 수시물 내부 완충자산 10%, 증권사 법정 만기별 비율은 산정 목적과 분모가 다릅니다.</td><td><a href="https://www.bok.or.kr/portal/main/contents.do?menuNo=200297" target="_blank" rel="noopener">한국은행 지급준비제도</a> · <a href="?q=제4-102조의8#regulations" data-reg-jump>금융투자업규정 제4-102조의8 제6항</a></td></tr>
        <tr><th scope="row">손익 예시</th><td>발행어음 25조 원, 수시물 50%→60%를 가정합니다. 기본 예시에서 현금 보유 기회비용과 외화국채 인정 후 운용수익에 같은 수익률 차이(연 ${RATE_RESPONSE_DEFAULTS.fxPickupBp}bp)를 적용합니다.</td><td>시장 비교 · 11월 13일 선발 4사 고시금리, 2026년 1분기 업권 만기 비중</td></tr>
        <tr><th scope="row">당사 수시물과 외화자산</th><td>수시물 비중은 2026년 11월 말과 12월 10일 모두 ${decemberFunding.demandPct}%입니다. 발행어음 ${decemberFunding.noteTril}조 원은 비교를 위한 가정입니다.</td><td>당사 수신 집계와 12월 10일 외화예금·외화국채 보유액</td></tr>
        <tr><th scope="row">일간 수신 변동</th><td>2026년 변동 절댓값 ${dailyFunding.absolute.count}건과 감소일 ${dailyFunding.decreases.count}일을 각각 집계했습니다. 95%와 99%는 정규분포 가정치입니다. 날짜별 원장이 없어 최대 감소일과 청약일의 일치 여부는 확인할 수 없습니다.</td><td>당사 일간 발행어음 수신 변동 집계표 · 억 원 단위 반올림</td></tr>
        <tr><th scope="row">인출 가정</th><td>누적 순유출률 8%는 스트레스 예시입니다. 7% 원화 하한과 최대 3%p 외화국채 인정은 검토안입니다.</td><td>내부 검증 필요 · 고객별 인출 원장, 환전·담보 결제 기록, 법정 유동성비율 산출표</td></tr>
      </tbody></table></div>
      <div class="rr-foot-links"><a class="btn" href="#pension-risk">← 리스크점검 체크리스트로 돌아가기</a><a class="btn" href="#funding">수신 · NIM · 2027 전망</a></div>
    </section>
  </div>`;
}

export function bindRateResponseReport(D) {
  const root = document.getElementById('rate-response-report');
  if (!root) return;
  const retail = D.rateResponseEvidence.kisRetail;
  const get = id => root.querySelector('#' + id);
  bindPeerQuotes(root);
  const periodButtons = root.querySelectorAll('[data-loan-period]');
  const periodTables = root.querySelectorAll('[data-loan-series]');
  periodButtons.forEach(button => button.addEventListener('click', () => {
    periodButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    periodTables.forEach(table => { table.hidden = table.dataset.loanSeries !== button.dataset.loanPeriod; });
  }));
  const {syncView, inset, cleanup} = bindReportNavigation(root, get('rr-rate-overview'));
  for (const target of [get('rr-sec-1'), get('rr-sec-3'), get('rr-bank-disclosure'), get('rr-household-lenders'), get('rr-loan-balances'), get('rr-sec-4'), get('rr-sec-5'), get('rr-sec-6'), get('rr-sec-7'), get('rr-quarterly-funding'), get('rr-peer-rates')]) {
    target?.addEventListener('ima:show-report-view', () => {
      syncView(Number(target.closest('[data-rr-panel]').dataset.rrPanel), false);
      const disclosure = target.matches('details');
      if (disclosure) target.setAttribute('open','');
      target.querySelector(disclosure ? 'summary' : 'h2, h3').focus({preventScroll:true});
      window.scrollTo({top:target.getBoundingClientRect().top+window.scrollY-inset(),behavior:'instant'});
    });
  }

  const balances = get('rr-loan-balances');
  balances.querySelector('summary').addEventListener('click', event => {
    if (balances.hasAttribute('open')) return;
    event.preventDefault();
    balances.dispatchEvent(new Event('ima:show-report-view'));
  });

  const fields = {
    totalNoteTril: ['rr-note-total','rr-term-total'],
    targetDemandPct: ['rr-target-dem','rr-term-dem'],
    fxCapPct: ['rr-fx-cap'], fxPickupBp: ['rr-fx-pickup'],
    premiumBalanceTril: ['rr-premium-book'], premiumBp: ['rr-premium-bp'],
    stressPct: ['rr-outflow'], otherKrwEok: ['rr-other-krw'], safetyEok: ['rr-safety']
  };
  const mixScenario = get('rr-mix-scenario');
  const data = {};
  let lastTerms = '';
  const update = (editing = null) => {
    const s = computeRateResponseSim(data);
    if (editing === null && data.premiumBalanceTril !== undefined) data.premiumBalanceTril = s.premiumBalanceTril;
    get('rr-premium-book').max = String(+s.targetDemandTril.toFixed(6));
    const values = { ...s, totalNoteTril:s.totalTril, targetDemandPct:s.targetDem, fxCapPct:s.fxCap, fxPickupBp:s.pickupBp };
    for (const [key, ids] of Object.entries(fields)) {
      for (const id of ids) {
        const el = get(id);
        if (el !== editing) el.value = String(+values[key].toFixed(6));
      }
    }
    if (mixScenario) mixScenario.innerHTML = demandScenario(s);
    get('rr-term-caption').innerHTML = termCaption(s,retail);
    get('rr-term-basis').textContent = fundingBasis(s,retail).label;
    const terms = get('rr-term-rows');
    const next = termRows(s,retail);
    if (lastTerms !== next) {
      const template = document.createElement('template');
      template.innerHTML = next;
      // Patch only the contents of the four buttons so keyboard focus is retained.
      [...terms.children].forEach((btn,i)=>{
        const row = template.content.children[i];
        btn.innerHTML = row.innerHTML;
        btn.setAttribute('aria-pressed',row.getAttribute('aria-pressed'));
      });
      lastTerms = next;
    }
    root.querySelector('.rr-reference').setAttribute('aria-pressed', String(s.selectedTerm === -1));
    get('rr-choice').innerHTML = renderChoice(s,retail);
    get('rr-premium-impact').innerHTML = premiumImpact(s,retail);
    get('rr-demand-effect').innerHTML = renderFundingEffect(s);
    const output = get('rr-sim-output');
    const expanded = [...output.querySelectorAll('details[open]')].map(el => el.id);
    output.innerHTML = renderSimSummaryHtml(s, retail);
    for (const id of expanded) get(id).setAttribute('open', '');
    get('rr-haircut').textContent = haircutText(s);
    get('rr-year-compare').textContent = yearComparison(s);
    get('rr-stress-output').innerHTML = renderStress(s);
  };
  for (const [key,ids] of Object.entries(fields)) {
    for (const id of ids) {
      const el = get(id);
      el.addEventListener('input', () => {
        data[key] = el.value;
        update(el);
      });
      el.addEventListener('change', () => {
        data[key] = inputNumber(el.value, Number(el.defaultValue), Number(el.min), Number(el.max));
        update();
      });
    }
  }
  root.querySelectorAll('[data-rr-term]').forEach(btn=>btn.addEventListener('click', () => {
    data.selectedTerm = Number(btn.dataset.rrTerm);
    update();
  }));
  root.querySelectorAll('[data-rr-reset]').forEach(btn=>btn.addEventListener('click', () => {
    for (const key of Object.keys(data)) delete data[key];
    update();
  }));
  return cleanup;
}

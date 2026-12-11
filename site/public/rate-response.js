// Linear storyline & slide-mode report for '#rate-response':
// "2027년 상반기 금리 환경에 따른 발행어음 대응"
// Connects macro rates (BOK 3.25%, 4Q nominal GDP), 2027 market expansion (61.33T -> 89.0T),
// domestic bank corporate loan concentration (78.4%), 3 strategic options, and the 2-tier buffer plan.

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
  cashDragBp: 100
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
  const onePctEok = targetDemandTril * 100;
  const totalBufferEok = onePctEok * d.bufferTotalPct;
  const fxRecognizedEok = onePctEok * fxCap;
  const krwFloorEok = totalBufferEok - fxRecognizedEok;
  const fxMarketValueEok = fxRecognizedEok / (1 - d.haircutPct / 100);

  // 1조 원 × 1bp = 연 1억 원. 조달비 절감, 추가 완충자산 비용, 기존/신규 완충자산의 운용차익을 분리한다.
  const grossWeightedEok = shiftedTril * (weightedTermRatePct - demandRatePct) * 100;
  const grossOneYrEok = shiftedTril * (oneYearRatePct - demandRatePct) * 100;
  const extraCashDragEok = shiftedTril * (d.bufferTotalPct / 100) * d.cashDragBp;
  const fxAddonEok = fxRecognizedEok * pickupBp / 10000;
  return {
    totalTril, targetDem, targetDemandTril, shiftedTril, fxCap, pickupBp,
    onePctEok, totalBufferEok, krwFloorEok, fxRecognizedEok, fxMarketValueEok,
    grossWeightedEok, grossOneYrEok, extraCashDragEok, fxAddonEok,
    weightedSavingBp: grossWeightedEok / totalTril,
    oneYearSavingBp: grossOneYrEok / totalTril,
    netShiftWeightedEok: grossWeightedEok - extraCashDragEok,
    netShiftOneYrEok: grossOneYrEok - extraCashDragEok,
    combinedWeightedEok: grossWeightedEok - extraCashDragEok + fxAddonEok,
    combinedOneYrEok: grossOneYrEok - extraCashDragEok + fxAddonEok
  };
}

// 한국은행 기준금리 추이의 변경일을 포함해 달력 일수로 가중한 분기평균, 단위 %.
// 출처 https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643
const quarterBasePct = Object.freeze({
  '201803': 1.5, '201806': 1.5, '201809': 1.5, '201812': 1.586957,
  '201903': 1.75, '201906': 1.75, '201909': 1.546196, '201912': 1.290761,
  '202003': 1.167582, '202006': 0.656593, '202009': 0.5, '202012': 0.5,
  '202103': 0.5, '202106': 0.5, '202109': 0.597826, '202112': 0.850543,
  '202203': 1.213889, '202206': 1.563187, '202209': 2.285326, '202212': 3.043478,
  '202303': 3.466667, '202306': 3.5, '202309': 3.5, '202312': 3.5,
  '202403': 3.5, '202406': 3.5, '202409': 3.5, '202412': 3.184783,
  '202503': 2.902778, '202506': 2.659341, '202509': 2.5, '202512': 2.5,
  '202603': 2.5, '202606': 2.5
});
const referencePremiumBp = 30;
const policyRateAtReview = 3.25;

export function backtestFundingRate(D) {
  const rows = [];
  for (const q of D?.fundingRate10YrDataset2016_2026?.quarterlyFirmRates ?? []) {
    const policy = quarterBasePct[q.baseMonth];
    const actual = q.notePct?.kis;
    if (!Number.isFinite(actual) || !Number.isFinite(policy)) continue;
    const spread = (actual - policy) * 100;
    rows.push({ quarter: q.baseMonth, actual, policy, estimate: policy + referencePremiumBp / 100, spread });
  }
  if (!rows.length) return { rows };
  const spreads = rows.map(r => r.spread).sort((a, b) => a - b);
  const n = spreads.length;
  return {
    rows,
    median: (spreads[Math.floor((n - 1) / 2)] + spreads[Math.floor(n / 2)]) / 2,
    mean: spreads.reduce((sum, n) => sum + n, 0) / n,
    mae: spreads.reduce((sum, n) => sum + Math.abs(n - referencePremiumBp), 0) / n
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

  const incumbent4 = chain.length ? sumGroup(['kis', 'kb', 'mirae', 'nh']) : { q3: 53.18, est: 62.20, delta: 9.02 };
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
    incumbent4,
    late3,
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
    late5Q3: late3.q3 + new2.q3,
    late5Est: late3.est + new2.est,
    late5Delta,
    late5SharePct
  };
}

const signed = (n, digits = 1) => (n < 0 ? '−' : n > 0 ? '+' : '') + fmt(Math.abs(n), digits);
const quarterLabel = key => key.slice(0, 4) + '.' + (Number(key.slice(4)) / 3) + 'Q';

function renderBacktest(D) {
  const { rows, median, mean, mae } = backtestFundingRate(D);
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
    <details class="rr-disclosure"><summary>분기별 실측치와 산식 보기</summary>
      <p>한국투자증권 별도 기준. FISIS 분기 이자비용(SF321 A27) ÷ 전·기말 발행어음 평균잔액(SF325 A13) × 400으로 연환산했습니다. 한국은행 기준금리는 변경일부터 분기 말까지 달력 일수로 가중했습니다. 가산폭은 실제 금리에서 기준금리를 뺀 값이며, 특정 만기 고시금리와는 다를 수 있습니다.</p>
      <div class="table-wrap"><table class="data-table"><caption class="sr-only">한국투자증권 분기 실효조달금리 백테스트</caption><thead><tr><th>분기</th><th>실제 조달금리</th><th>평균 기준금리</th><th>기준금리 +30bp</th><th>실제 가산폭</th></tr></thead>
      <tbody>${rows.map(r => `<tr><th scope="row">${quarterLabel(r.quarter)}</th><td>${fmt(r.actual)}%</td><td>${fmt(r.policy)}%</td><td>${fmt(r.estimate)}%</td><td>${signed(r.spread)}bp</td></tr>`).join('')}</tbody></table></div>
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

function renderRatePaths() {
  const paths = [[0,'현재 기준선'],[1,'기본 전망'],[2,'기본 전망'],[3,'상방 예시'],[4,'상방 예시']];
  return `<article class="rr-inset" id="rr-rate-paths"><h3>내년에 인상이 두 차례를 넘으면?</h3>
    <p>2026년 12월 11일 현재 공개된 기관 전망을 참고해 <b>한두 차례의 추가 인상</b>을 기본 경로로 놓았습니다. 한국경제연구원은 한두 차례, 모건스탠리는 두 차례 인상을 전망했습니다. 반도체 호황으로 명목성장률이 높은 수준을 이어가고, 초과세수를 국민배당금 등으로 환류하는 방안이 시행돼 내수와 물가를 자극하면 세 차례 이상 오르는 경로도 점검할 필요가 있습니다. 국민배당금은 논의 단계입니다.</p>
    <div class="table-wrap"><table class="data-table"><caption>한 번에 25bp 인상, 가산폭 30bp 유지 가정</caption><thead><tr><th>추가 인상</th><th>기준금리</th><th>모형 조달금리</th><th>현재 기준선 대비</th></tr></thead><tbody>
    ${paths.map(([n,label]) => {
      const rate = policyRateAtReview + n * 0.25;
      return `<tr class="${n>2?'rr-row-warn':''}"><th scope="row">${n}회 · ${label}</th><td>${fmt(rate)}%</td><td><b>${fmt(rate+referencePremiumBp/100)}%</b></td><td>${signed(n*25,0)}bp</td></tr>`;
    }).join('')}</tbody></table></div>
    <p>세 번째 인상은 두 차례 경로보다 조달원가를 <b>25bp</b> 더 높입니다. 25조 원 전액이 재가격된 뒤 1년간 유지되면 연 <b>625억 원</b>의 추가 이자비용입니다. 실제 반영 시점은 수시물 금리 조정일과 기간물 차환일에 따라 달라집니다. 신규 사업자의 특판 경쟁은 여기에 더해질 수 있습니다.</p>
    <p class="rr-source"><a href="https://news.google.com/rss/articles/CBMiakFVX3lxTE1IZzMzLU8wZUZBcGxWSWVwclFhOFZOM3QwZklHMEN4Yi1YQ3Q0cHRXZm9MaXk4ZzJGUTBabU9fUm5NNVg5M2EyWExKdmtWQVYzSXFDa2pIRVlOT1k5ZzNoZDhIXzlWU1hza3c?oc=5" target="_blank" rel="noopener">한경연 전망 보도 · 12월 7일</a> · <a href="https://news.google.com/rss/articles/CBMidEFVX3lxTE5JcU01LVg1TDFvZ21KVG9SaVJqLWx0NEN1Wk5pcDFiWlVyZDFoVWhoc29FTDBJeHVjMENSUjhSWGJSTzZET29jb0Q1Qm1jdTlrZnlUd21uRWRRODlBZzZUZVd3bFB5YnYtM1BjcjJfVGlIRnhW0gF0QVVfeXFMT3dDLW5idmdhRk1neGtjOUp5UHpTeHZqb0ZVNmdtTEtRX0ZzWE5ubFljdE5CRmdpcDBPVm1oOFgxVHdvT0wwS2kxQmJfWmdBMG1nNVBJeE9qMzZRTC1KdDlZM1JEMnVPRGlVTzRJOE5SOEJ6RHo?oc=5" target="_blank" rel="noopener">모건스탠리 전망 보도 · 12월 1일</a> · <a href="https://news.google.com/rss/articles/CBMiVEFVX3lxTE9fZ0NrakJOZ205NnR6SGp5OTVHQjRON0o2OTZtQXdJNDczQnVwLTJfNnBsMU5MTHhIc3VkSFU3VDdzUTJKTHhWVl9TLU1mTHVLaEl5WA?oc=5" target="_blank" rel="noopener">국민배당 논의 · 12월 1일</a></p>
  </article>`;
}

function renderLiquidityBasis() {
  return `<div class="rr-basis" id="rr-liquidity-basis">
    <section><h3>발행어음에 적용되는 법정 기준</h3><p>금융투자업규정 제4-102조의8 제6항은 단기금융업무에서 <b>1개월과 3개월 각각</b> 해당 기간 내 상환할 자금 이상으로 같은 기간 내 만기도래 자산을 유지하도록 합니다(각 100% 이상). 수시물 대비 당일 원화 현금을 몇 % 둘지는 별도 관리 항목입니다.</p><a class="reg-internal-link" href="?q=제4-102조의8#regulations" data-reg-jump>금융투자업규정 제4-102조의8 제6항</a></section>
    <section><h3>당사가 수시물의 10%를 두는 이유</h3><p>당사 내부 관리기준으로 공유된 수치입니다. 고객이 당일 인출할 수 있고 거액 법인 자금이 한꺼번에 빠질 수 있어, 자산이 만기 전에 현금화될 때까지 원화 지급재원을 확보하는 취지입니다. 최초 10%의 산정 근거는 공개자료로 확인되지 않아 내부 유출 실측과 대조할 사항입니다.</p><a href="?q=guide-demand-note-cash-buffer#questions">수시성 수신 10% 검토 자료</a></section>
    <section><h3>은행의 7%와 당사의 제안</h3><p>한국은행 지급준비제도에서 일반·특수은행의 요구불예금 등이 속하는 ‘기타예금’ 지급준비율은 <b>7%</b>입니다. 한국은행법 제55조에 근거한 지급준비제도이며, 은행의 예금 종류별 적립률입니다. 당사 원화 하한을 설계할 때는 실제 인출 기록과 현금화 속도를 기준으로 판단합니다.</p><a href="https://www.bok.or.kr/portal/main/contents.do?menuNo=200297" target="_blank" rel="noopener">한국은행 지급준비제도 · 예금 종류별 비율</a></section>
  </div>
  <p class="rr-emphasis"><b>제안은 총 10% 유지입니다.</b> 수시물 대비 최소 7%는 당일 지급 가능한 원화 현금성자산으로 두고, 나머지 최대 3%p에 한해 적격 외화국채의 인정액을 채웁니다. 외화국채가 부족하면 차액도 원화로 보유합니다. 이때 7%는 제안한 원화 하한입니다. 당일 유출 스트레스가 더 크면 원화 하한을 더 높게 잡습니다.</p>`;
}

function renderFundingEffect(s) {
  return `<h3>기간물 차환분을 수시물로 바꾸면</h3>
    <p>발행어음 ${fmt(s.totalTril,1)}조 원 중 수시물 비중을 50%에서 ${fmt(s.targetDem,1)}%로 높이면 <b>${fmt(s.shiftedTril,2)}조 원</b>의 조달금리가 바뀝니다. 기존 기간물은 만기에 교체하고 수시 금리는 동일하다고 가정했습니다.</p>
    <div class="table-wrap"><table class="data-table"><caption>동일 잔액을 1년 유지한 경우 · 세전</caption>
    <thead><tr><th>대체할 기간물</th><th>수시물과 금리차</th><th>전체 조달금리 하락폭</th><th>연 이자비용 절감</th></tr></thead>
    <tbody><tr><th scope="row">기존 만기 구성 비례</th><td>${fmt((weightedTermRatePct-demandRatePct)*100,1)}bp</td><td><b>${fmt(s.weightedSavingBp,1)}bp</b></td><td><b>${fmt(s.grossWeightedEok,1)}억 원</b></td></tr>
    <tr><th scope="row">1년물 우선 차환</th><td>${fmt((oneYearRatePct-demandRatePct)*100,0)}bp</td><td><b>${fmt(s.oneYearSavingBp,1)}bp</b></td><td><b>${fmt(s.grossOneYrEok,1)}억 원</b></td></tr></tbody></table></div>
    <p>수시물 증가분에 필요한 현금성자산도 늘어납니다. 기존 10%를 전부 원화로 채우는 경우의 추가 보유비용을 연 100bp로 가정하면 <b>${fmt(s.extraCashDragEok,1)}억 원</b>입니다. 이를 차감한 조달구성 변경 효과는 연 <b>${fmt(s.netShiftWeightedEok,1)}억~${fmt(s.netShiftOneYrEok,1)}억 원</b>입니다.</p>`;
}

export function renderSimSummaryHtml(s) {
  const krwPct = RATE_RESPONSE_DEFAULTS.bufferTotalPct - s.fxCap;
  return `<div class="rr-money-flow" aria-label="외화국채로 대체할 수 있는 금액">
    <div><span>발행어음 잔액</span><b>${fmt(s.totalTril,1)}조 원</b></div>
    <div><span>수시물 ${fmt(s.targetDem,1)}%</span><b>${fmt(s.targetDemandTril,2)}조 원</b></div>
    <div><span>수시물의 1%p</span><b>${fmt(s.onePctEok,0)}억 원</b></div>
    <div><span>외화국채 ${fmt(s.fxCap,1)}%p 인정액</span><b id="rr-fx-amount">${fmt(s.fxRecognizedEok,0)}억 원</b></div>
  </div>
  <figure class="rr-buffer-figure"><figcaption>내부 유동성 완충자산 합계 ${fmt(s.totalBufferEok/10000,2)}조 원 · 수시물의 10%</figcaption>
    <div class="rr-buffer-meter" role="img" aria-label="원화 현금성 ${fmt(krwPct,1)}%, 외화국채 ${fmt(s.fxCap,1)}%"><i style="width:${krwPct*10}%"></i><i style="width:${s.fxCap*10}%"></i></div>
    <p>원화 현금성 <b>${fmt(krwPct,1)}% · ${fmt(s.krwFloorEok,0)}억 원</b>　외화국채 <b>${fmt(s.fxCap,1)}% · ${fmt(s.fxRecognizedEok,0)}억 원</b></p>
  </figure>
  <div class="rr-grid2 rr-effects">
    <section><h3>조달 쪽 · 기간물 이자비용 절감</h3><strong>${fmt(s.grossWeightedEok,1)}억~${fmt(s.grossOneYrEok,1)}억 원 / 년</strong><p>전체 발행어음 원가가 ${fmt(s.weightedSavingBp,1)}~${fmt(s.oneYearSavingBp,1)}bp 낮아집니다. 기간물의 실제 차환 순서에 따라 달라집니다.</p></section>
    <section><h3>운용 쪽 · 현금 대비 외화국채 추가수익</h3><strong id="rr-fx-income">연 ${fmt(s.fxAddonEok,1)}억 원</strong><p>${fmt(s.fxRecognizedEok,0)}억 원 × 현금 대비 순수익률 ${fmt(s.pickupBp/100,2)}%(${fmt(s.pickupBp,0)}bp). 순수익률은 환헤지·거래비용과 기존 현금 이자를 반영한 시나리오입니다.</p></section>
  </div>
  <div class="rr-total"><b>두 조치를 함께 적용한 연간 효과</b><strong id="rr-combined">${fmt(s.combinedWeightedEok,1)}억~${fmt(s.combinedOneYrEok,1)}억 원</strong><p>조달 이자 절감 − 수시물 증가에 따른 원화 기준 추가 보유비용 ${fmt(s.extraCashDragEok,1)}억 원 + 외화국채 운용차익 ${fmt(s.fxAddonEok,1)}억 원. 비교 출발점은 수시물 50%, 완충자산 전액 원화입니다.</p></div>
  <details class="rr-disclosure"><summary>연중 적용기간과 외화국채 인정액 계산</summary><p>운용차익은 전환 가능한 인정액을 기준으로 한 1년 평잔 예시입니다. 반년만 유지하면 연간 효과의 약 절반입니다. 시가 할인율을 5%로 두면 ${fmt(s.fxRecognizedEok,0)}억 원을 인정받는 데 필요한 시가는 ${fmt(s.fxMarketValueEok,0)}억 원입니다. 할인·담보 소요분의 별도 조달비용이 있으면 실제 손익에서 추가 차감합니다.</p></details>`;
}

export function renderRateResponseReport(D) {
  const m = deriveMarketGroups(D);
  const sim = computeRateResponseSim();

  const stepTitles = [
    '01 세 가지 선택지',
    '02 금리·조달비',
    '03 수신 경쟁',
    '04 은행 여신',
    '05 운용·총량',
    '06 조달비 절감',
    '07 현금성자산',
    '08 인출 대응',
    '09 전제·원자료'
  ];

  return `<div class="rr-page" id="rate-response-report">
    <div class="rr-topbar">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <a class="btn" href="#pension-risk">← 리스크점검 목록으로</a>
        <span class="badge amber">리스크점검 심층 대응 보고서</span>
      </div>
      <div class="chips" role="group" aria-label="보고서 보기 방식">
        <button type="button" class="chip active" data-rr-mode="linear">스토리라인 연속 보기</button>
        <button type="button" class="chip" data-rr-mode="slide">슬라이드 넘겨보기 (1장씩)</button>
      </div>
    </div>

    <nav class="rr-step-nav" aria-label="스토리라인 단계 이동">
      ${stepTitles.map((label, idx) => `<button type="button" class="rr-step-pill ${idx === 0 ? 'active' : ''}" data-rr-step="${idx}">${label}</button>`).join('')}
      <div class="rr-slide-pager" id="rr-slide-pager" hidden>
        <button type="button" class="btn" id="rr-prev">◀ 이전</button>
        <strong id="rr-slide-count">1 / ${stepTitles.length}</strong>
        <button type="button" class="btn primary" id="rr-next">다음 ▶</button>
      </div>
    </nav>

    <section class="rr-hero">
      <div class="rr-hero-eyebrow">한국투자증권 · 2027년 상반기 리스크점검</div>
      <h1>금리 환경에 따른 발행어음 대응</h1>
      <p class="rr-hero-sub">단기 발행어음의 차환금리는 오르는데, 기업에 장기로 빌려줄 때 받을 수 있는 금리는 덜 오른다면 어떨까요? 금리곡선과 기업대출 경쟁을 함께 놓고 대응을 살펴봅니다.</p>
    </section>
    <figure id="rr-rate-overview" class="panel rr-overview" aria-labelledby="rr-overview-caption">
      <figcaption id="rr-overview-caption">장단기 금리차가 좁아질 때, 왜 발행어음 마진은 더 눌릴까?</figcaption>
      <div class="rr-overview-flow">
        <div class="rr-overview-drivers">
          <div class="rr-overview-driver">
            <div class="rr-overview-curve">
              <strong>금리곡선 평탄화</strong>
              <svg viewBox="0 0 136 80" role="img" aria-label="평탄화 전과 후의 수익률곡선 개념도. 단기금리가 장기금리보다 더 올라 기울기가 완만해집니다.">
                <path d="M11 8V60H129" fill="none" stroke="#a3b3c4"/>
                <path d="M15 54L124 21" fill="none" stroke="#687b90" stroke-width="2" stroke-dasharray="4 3"/>
                <path d="M15 27L124 16" fill="none" stroke="#004ea2" stroke-width="3"/>
                <text x="28" y="20" fill="#004ea2">평탄화 후</text>
                <text x="68" y="48" fill="#4a5c70">평탄화 전</text>
                <text x="10" y="75" fill="#4a5c70">단기</text><text x="128" y="75" text-anchor="end" fill="#4a5c70">장기</text>
              </svg>
            </div>
            <dl class="rr-overview-factors">
              <div>
                <dt>단기금리 상승</dt>
                <dd>전쟁으로 에너지·물류비가 오르고 반도체 호황으로 2026~2027년 경기가 강하면, 한국은행이 매파적 기조를 이어갈 것이란 기대가 단기금리를 밀어 올립니다.</dd>
              </div>
              <div>
                <dt>장기금리 상승 제한</dt>
                <dd>반도체 호황의 지속 여부는 불확실합니다. 중장기 물가가 안정될 것이란 기대까지 더해지면 장기금리는 단기금리만큼 오르기 어렵습니다.</dd>
              </div>
            </dl>
          </div>
          <div class="rr-overview-driver">
            <strong>기업여신 가산금리 압박</strong>
            <dl class="rr-overview-factors">
              <div>
                <dt>가계대출 억제 · 기업금융 확대</dt>
                <dd>주택담보대출 위험가중치 하한이 높아지면 은행은 같은 대출에도 자본을 더 써야 합니다. 생산적 금융 정책은 은행의 기업대출 확대를 유도하고, 발행어음·IMA 사업자에게는 모험자본 공급 의무를 부과합니다.</dd>
              </div>
              <div>
                <dt>저리 지원 · 운용 경쟁 심화</dt>
                <dd>국민성장펀드의 저리대출은 지원 대상 기업의 이자 부담을 덜어줍니다. 은행·증권사가 같은 우량 기업을 두고 경쟁하면 신규 여신의 가산금리도 낮아집니다.</dd>
              </div>
            </dl>
          </div>
        </div>
        <div class="rr-overview-margin">
          <strong>순이자마진(NIM)<br> 하락 압력</strong>
          <p>단기 어음 차환비용은 먼저 오릅니다. 장단기 금리차가 줄고 기업여신 가산금리까지 낮아지면 장기로 운용해도 조달비 상승분을 만회하기 어렵습니다.</p>
        </div>
        <ol class="rr-overview-choices" aria-label="마진 압박에 대응하는 세 가지 선택지">
          <li><span aria-hidden="true">①</span> 운용자산 교체</li>
          <li><span aria-hidden="true">②</span> 외형 확대 속도 조절</li>
          <li><span aria-hidden="true">③</span> 수시물 비중 확대</li>
        </ol>
      </div>
      <details class="rr-disclosure rr-overview-sources">
        <summary>금융위원회 정책 근거 보기</summary>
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
      <p class="rr-emphasis">리스크관리의 질문은 세 번째 선택에서 달라집니다. 조달비를 줄이면서도 고객이 돈을 찾는 날 원화로 지급할 수 있을까요?</p>
    </section>

    <!-- STEP 02 -->
    <section class="panel rr-section" data-rr-panel="1" id="rr-sec-1">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 02 · 거시 금리 환경 (한은 기준금리 3.25% &amp; 최근 4개 분기 명목 GDP)</div>
          <h2>단기 조달비가 먼저 오르면 운용마진은 얼마나 압박받을까?</h2>
        </div>
        <span class="badge amber">02 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>국고채 수익률곡선 평탄화 추이 ('26.2Q ➔ '26.11.13 ➔ '26.11말 금통위 후)</b>
            <span class="badge red">기준금리 3.25% ('26.11.26)</span>
          </div>
          <svg viewBox="0 0 520 245" class="rr-chart-svg" role="img" aria-label="국고채 3년 빼기 1년 스프레드가 50.2bp에서 0bp 수준으로 평탄화된 추이">
            <rect width="520" height="245" rx="8" fill="#fff"/>
            <line x1="50" y1="202" x2="492" y2="202" stroke="#64748b" stroke-width="1.3"/>
            <line x1="50" y1="50" x2="492" y2="50" stroke="#e2e8f0" stroke-dasharray="4 3"/>
            <line x1="50" y1="101" x2="492" y2="101" stroke="#e2e8f0" stroke-dasharray="4 3"/>
            <line x1="50" y1="152" x2="492" y2="152" stroke="#e2e8f0" stroke-dasharray="4 3"/>
            <text x="42" y="54" font-size="10" fill="#64748b" text-anchor="end">4.1%</text>
            <text x="42" y="105" font-size="10" fill="#64748b" text-anchor="end">3.6%</text>
            <text x="42" y="156" font-size="10" fill="#64748b" text-anchor="end">3.1%</text>
            <text x="42" y="206" font-size="10" fill="#64748b" text-anchor="end">2.6%</text>
            <polyline fill="none" stroke="#94a3b8" stroke-width="2.3" stroke-dasharray="5 3" points="85,196 185,150 285,110 385,99 468,80"/>
            <text x="185" y="167" font-size="10" fill="#64748b" font-weight="700" text-anchor="middle">3.12% ('26.2Q)</text>
            <polyline fill="none" stroke="#0f6e56" stroke-width="2.8" points="85,140 185,97 285,86 385,85 468,60"/>
            <circle cx="185" cy="97" r="4" fill="#0f6e56"/><text x="185" y="85" font-size="10" font-weight="700" fill="#0f6e56" text-anchor="middle">3.64%</text>
            <circle cx="385" cy="85" r="4" fill="#0f6e56"/><text x="385" y="73" font-size="10" font-weight="700" fill="#0f6e56" text-anchor="middle">3.75%</text>
            <line x1="185" y1="92" x2="385" y2="93" stroke="#c4362e" stroke-width="4"/>
            <circle cx="185" cy="92" r="5.5" fill="#c4362e"/><circle cx="385" cy="93" r="5.5" fill="#c4362e"/>
            <rect x="166" y="110" width="248" height="28" rx="6" fill="#fef2f2" stroke="#fca5a5"/>
            <text x="290" y="128" font-size="10.5" font-weight="800" fill="#b91c1c" text-anchor="middle">11.26 기준금리 3.25% 인상 후: 1Y(3.69%) ≈ 3Y(3.68%)</text>
            <text x="85" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">3개월</text>
            <text x="185" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">1년물</text>
            <text x="285" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">2년물</text>
            <text x="385" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">3년물</text>
            <text x="468" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">10년물</text>
          </svg>
        </div>
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>한국 명목 GDP 성장률 최근 4개 분기 추이 (한은 국민소득)</b>
            <small class="muted">단위: 조 원(계절조정) · %</small>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">분기</th>
                  <th scope="col">명목 GDP(SA)</th>
                  <th scope="col">명목 전년비(YoY)</th>
                  <th scope="col">명목 전기비(QoQ)</th>
                  <th scope="col">실질 전기비</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>2025. 4Q</td><td class="rr-num">692.1조</td><td class="rr-num"><b>+6.0%</b></td><td class="rr-num">+3.9%</td><td class="rr-num">−0.2%</td></tr>
                <tr><td>2026. 1Q</td><td class="rr-num">764.9조</td><td class="rr-num"><b>+17.1%</b></td><td class="rr-num rr-red"><b>+10.5%</b></td><td class="rr-num">+1.8%</td></tr>
                <tr><td>2026. 2Q</td><td class="rr-num">834.9조</td><td class="rr-num"><b>+26.4%</b></td><td class="rr-num rr-red"><b>+9.2%</b></td><td class="rr-num">+0.6%</td></tr>
                <tr class="rr-row-warn"><td><b>2026. 3Q (잠정)</b></td><td class="rr-num"><b>~867.5조</b></td><td class="rr-num rr-red"><b>+29.7%</b></td><td class="rr-num rr-teal"><b>+3.9% (둔화)</b></td><td class="rr-num"><b>+1.1%</b></td></tr>
              </tbody>
            </table>
          </div>
          <div class="callout" style="margin:12px 0 0">
            <b>금리 Flat의 두 축</b>
            <p>• <b>단기 상방(3.25%):</b> 반도체 수출단가 급등·물가(PPI +7.7% · CPI +2.8%)로 전년비 명목 성장률이 +29.7%에 달하며 한은이 '26.11.26 기준금리를 3.25%로 인상.<br>• <b>장기 상단 제한:</b> 반면 전기비(QoQ) 명목 성장률은 +10.5% ➔ +3.9%로 둔화되고 비IT 내수 부진·안전자산 선호가 겹쳐 장기 국고채 금리 상승은 막힘.</p>
          </div>
        </div>
      </div>
      ${renderBacktest(D)}
      ${renderRatePaths()}
    </section>

    <!-- STEP 03: NEW 2027 MARKET SIZE FORECAST & COMPETITOR FUNDING WAR -->
    <section class="panel rr-section" data-rr-panel="2" id="rr-sec-2">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 03 · 경쟁사 신규 등장과 수신 경쟁 (포털 2027년 시장 규모 예측 연동)</div>
          <h2>2027년 어음 순증(+${fmt(m.noteDelta, 1)}조)의 ${fmt(m.late5SharePct, 0)}%가 후발·신규 5사 전망 물량이다</h2>
        </div>
        <span class="badge red">03 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>실적에서 전망으로: 발행어음 + IMA 시장 성장 추이 (조 원)</b>
            <a href="#funding" style="font-size:11.5px;font-weight:700;color:#004ea2">수신 전망 탭 상세 ↗</a>
          </div>
          <svg viewBox="0 0 540 250" class="rr-chart-svg" role="img" aria-label="2021년 23.2조에서 2026.3Q ${fmt(m.totalQ3)}조, 2027E ${fmt(m.total27, 0)}조로 확대되는 시장 전망 그래프">
            <rect width="540" height="250" rx="8" fill="#fff"/>
            <rect x="420" y="16" width="100" height="196" rx="5" fill="#f3f7fd"/>
            <line x1="46" y1="212" x2="516" y2="212" stroke="#64748b" stroke-width="1.3"/>
            <line x1="46" y1="150" x2="516" y2="150" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <line x1="46" y1="88" x2="516" y2="88" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <line x1="46" y1="26" x2="516" y2="26" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <text x="38" y="216" font-size="10" fill="#64748b" text-anchor="end">0</text>
            <text x="38" y="154" font-size="10" fill="#64748b" text-anchor="end">30</text>
            <text x="38" y="92" font-size="10" fill="#64748b" text-anchor="end">60</text>
            <text x="38" y="30" font-size="10" fill="#64748b" text-anchor="end">90</text>
            <path d="M65,212 L65,164 L133,149 L201,137 L269,126 L337,106 L412,85 L412,212 Z" fill="#dbeafe" fill-opacity="0.6"/>
            <polyline fill="none" stroke="#004ea2" stroke-width="3" points="65,164 133,149 201,137 269,126 337,106 412,85"/>
            <line x1="412" y1="85" x2="492" y2="28" stroke="#c4362e" stroke-width="3.2" stroke-dasharray="6 4"/>
            <circle cx="65" cy="164" r="3.5" fill="#fff" stroke="#004ea2" stroke-width="2"/><text x="65" y="154" font-size="10" fill="#475569" text-anchor="middle">23.2</text>
            <circle cx="133" cy="149" r="3.5" fill="#fff" stroke="#004ea2" stroke-width="2"/><text x="133" y="139" font-size="10" fill="#475569" text-anchor="middle">30.7</text>
            <circle cx="201" cy="137" r="3.5" fill="#fff" stroke="#004ea2" stroke-width="2"/><text x="201" y="127" font-size="10" fill="#475569" text-anchor="middle">36.1</text>
            <circle cx="269" cy="126" r="3.5" fill="#fff" stroke="#004ea2" stroke-width="2"/><text x="269" y="116" font-size="10" fill="#475569" text-anchor="middle">41.5</text>
            <circle cx="337" cy="106" r="3.5" fill="#fff" stroke="#004ea2" stroke-width="2"/><text x="337" y="96" font-size="10" fill="#475569" text-anchor="middle">50.9</text>
            <circle cx="412" cy="85" r="5" fill="#fff" stroke="#0f243e" stroke-width="2.5"/><text x="404" y="72" font-size="11" font-weight="800" fill="#0f243e" text-anchor="middle">${fmt(m.totalQ3, 2)}조</text>
            <circle cx="492" cy="28" r="6" fill="#fff" stroke="#c4362e" stroke-width="3"/><text x="478" y="18" font-size="12.5" font-weight="800" fill="#c4362e" text-anchor="middle">${fmt(m.total27, 1)}조</text>
            <rect x="268" y="154" width="242" height="46" rx="6" fill="#fef2f2" stroke="#fca5a5"/>
            <text x="389" y="172" font-size="10.5" font-weight="800" fill="#991b1b" text-anchor="middle">발행어음 ${fmt(m.noteQ3, 2)}➔${fmt(m.note27, 1)}조 (+${fmt(m.noteDelta, 2)}조)</text>
            <text x="389" y="190" font-size="10" font-weight="700" fill="#b91c1c" text-anchor="middle">IMA ${fmt(m.imaQ3, 2)}➔${fmt(m.ima27, 1)}조  |  인가사 4사 ➔ 9사 확대</text>
            <text x="65" y="232" font-size="10" fill="#64748b" text-anchor="middle">'21(4사)</text>
            <text x="133" y="232" font-size="10" fill="#64748b" text-anchor="middle">'22</text>
            <text x="201" y="232" font-size="10" fill="#64748b" text-anchor="middle">'23</text>
            <text x="269" y="232" font-size="10" fill="#64748b" text-anchor="middle">'24</text>
            <text x="337" y="232" font-size="10" fill="#64748b" text-anchor="middle">'25</text>
            <text x="412" y="232" font-size="10.5" font-weight="800" fill="#0f243e" text-anchor="middle">'26.3Q(8사)</text>
            <text x="492" y="232" font-size="10.5" font-weight="800" fill="#c4362e" text-anchor="middle">'27E(9사)</text>
          </svg>
          <p class="muted" style="font-size:11.5px;margin-top:6px">* OpenDART '26.3Q 확정(${fmt(m.totalQ3, 2)}조) 대비 +${fmt(m.totalDelta, 2)}조(+${fmt(m.totalGrowthPct, 1)}%) 성장 전망 · 삼성·메리츠 각 연말 4.0조(연평잔 2.0조) 동일 기준.</p>
        </div>
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>9대 종투사 발행어음 순증(+${fmt(m.noteDelta, 2)}조) 주도 그룹 분해 (IMA 별도)</b>
            <span class="badge red">후발·신규 5사 ${fmt(m.late5SharePct, 1)}% 집중</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">경쟁 그룹 (인가 시점)</th>
                  <th scope="col">'26.3Q 확정</th>
                  <th scope="col">'27E 전망</th>
                  <th scope="col">어음 순증액</th>
                  <th scope="col">순증 비중</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>선발 4사</b> (한투·KB·미래·NH)<br><small class="muted">당사 ${fmt(m.kisNoteTril, 2)}➔26.90조 (한도 ${fmt(m.kisUsagePct, 1)}%)</small></td>
                  <td class="rr-num">${fmt(m.incumbent4.q3, 2)}조</td>
                  <td class="rr-num">${fmt(m.incumbent4.est, 2)}조</td>
                  <td class="rr-num"><b>+${fmt(m.incumbent4.delta, 2)}조</b></td>
                  <td class="rr-num">${fmt((m.incumbent4.delta / m.noteDelta) * 100, 1)}%</td>
                </tr>
                <tr>
                  <td><b>'25말 인가 후발 3사</b><br><small class="muted">키움(6.0) · 하나(4.5) · 신한(3.3조)</small></td>
                  <td class="rr-num">${fmt(m.late3.q3, 2)}조</td>
                  <td class="rr-num"><b>${fmt(m.late3.est, 2)}조</b></td>
                  <td class="rr-num rr-amber"><b>+${fmt(m.late3.delta, 2)}조</b></td>
                  <td class="rr-num rr-amber"><b>${fmt((m.late3.delta / m.noteDelta) * 100, 1)}%</b></td>
                </tr>
                <tr class="rr-row-warn">
                  <td><b>★ '26.09 신규 인가 2사</b><br><small class="muted">삼성(4.0) · 메리츠(4.0조, 평잔 각 2.0조)</small></td>
                  <td class="rr-num">${fmt(m.new2.q3, 2)}조</td>
                  <td class="rr-num"><b>${fmt(m.new2.est, 2)}조</b></td>
                  <td class="rr-num rr-red"><b>+${fmt(m.new2.delta, 2)}조</b></td>
                  <td class="rr-num rr-red"><b>${fmt((m.new2.delta / m.noteDelta) * 100, 1)}%</b></td>
                </tr>
                <tr style="background:#f3f6fb">
                  <td><b>발행어음 합계</b><br><small style="color:#b91c1c;font-weight:700">(↳ 후발·신규 5사 소계)</small></td>
                  <td class="rr-num"><b>${fmt(m.noteQ3, 2)}조</b><br><small>(${fmt(m.late5Q3, 2)}조)</small></td>
                  <td class="rr-num"><b>${fmt(m.note27, 2)}조</b><br><small style="color:#b91c1c;font-weight:700">(${fmt(m.late5Est, 2)}조)</small></td>
                  <td class="rr-num"><b>+${fmt(m.noteDelta, 2)}조</b><br><small style="color:#b91c1c;font-weight:800">(+${fmt(m.late5Delta, 2)}조!)</small></td>
                  <td class="rr-num"><b>100.0%</b><br><small style="color:#b91c1c;font-weight:800">(${fmt(m.late5SharePct, 1)}%)</small></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="callout amber" style="margin:12px 0 0">
            <b>사업자 확대가 만드는 추가 조달 압력</b>
            <p>포털 전망을 달성하려면 <b>후발·신규 5사의 발행어음이 합계 ${fmt(m.late5Delta, 2)}조 원 순증</b>해야 합니다. 같은 고객 자금을 두고 모집하면 경쟁사의 특판이 만기 차환 금리까지 끌어올릴 수 있습니다. 이 효과는 앞 단계의 기준금리 인상 시나리오와 별개입니다.</p>
          </div>
        </div>
      </div>
      ${renderSpecialOfferEvidence(D?.promissoryNoteSpecialOffers2026)}
      <details id="rr-pension" class="rr-disclosure"><summary>퇴직연금으로 수신 경로가 열릴 가능성은?</summary>
        <p>사업자별로 발행어음 편입이 확대되면 만기 자금의 재예치와 신규 고객 유치 경로가 넓어질 수 있습니다. 실제 편입 여부는 계좌 유형, 사업자의 상품 목록과 약관을 확인해야 합니다. 위 전망에는 연금 유입분을 별도로 가산하지 않았습니다.</p>
        <a href="?q=guide-pension-eligibility#questions">퇴직연금 편입 가능 여부 Q&amp;A</a>
      </details>
    </section>

    <!-- STEP 04: BANK CORPORATE LOAN CONCENTRATION -->
    <section class="panel rr-section" data-rr-panel="3" id="rr-sec-3">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 04 · 운용 단 경쟁 심화 (20개 일반은행 원화대출 잔액 순증)</div>
          <h2>은행 대출 잔액 순증의 78.4%가 법인에 집중됐다</h2>
        </div>
        <span class="badge amber">04 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>일반은행 20개사 원화대출 잔액 순증 · 조 원</b>
            <span class="badge blue">개인사업자 완전 분리</span>
          </div>
          <svg viewBox="0 0 460 255" class="rr-chart-svg" role="img" aria-label="은행권 원화대출 잔액 순증 중 개인사업자를 제외한 순수 법인기업 비중이 5년 평균 64.1%에서 2026년 상반기 78.4%로 상승">
            <rect width="460" height="255" rx="8" fill="#fff"/>
            <rect x="16" y="12" width="11" height="11" rx="2" fill="#94a3b8"/><text x="32" y="22" font-size="10" font-weight="700" fill="#475569">① 가계대출</text>
            <rect x="104" y="12" width="11" height="11" rx="2" fill="#f59e0b"/><text x="120" y="22" font-size="10" font-weight="700" fill="#b45309">② 소호(개인사업자)</text>
            <rect x="236" y="12" width="11" height="11" rx="2" fill="#004ea2"/><text x="252" y="22" font-size="10" font-weight="700" fill="#004ea2">③ 법인기업(개인사업자 제외)</text>
            <line x1="30" y1="192" x2="438" y2="192" stroke="#475569" stroke-width="1.4"/>
            <line x1="30" y1="74" x2="438" y2="74" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <line x1="30" y1="133" x2="438" y2="133" stroke="#e2e8f0" stroke-dasharray="3 3"/>
            <rect x="50" y="146" width="28" height="46" rx="2" fill="#94a3b8"/><text x="64" y="140" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">+16.2</text>
            <rect x="82" y="170" width="28" height="22" rx="2" fill="#f59e0b"/><text x="96" y="164" font-size="9.5" font-weight="700" fill="#b45309" text-anchor="middle">+7.6</text>
            <rect x="114" y="72" width="28" height="120" rx="2" fill="#004ea2"/><text x="128" y="65" font-size="10" font-weight="800" fill="#004ea2" text-anchor="middle">+42.6</text>
            <text x="96" y="224" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">'21~'25 연평균</text>
            <text x="96" y="240" font-size="9.5" font-weight="700" fill="#004ea2" text-anchor="middle">(법인비중 64.1%)</text>
            <rect x="188" y="106" width="28" height="86" rx="2" fill="#94a3b8"/><text x="202" y="100" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">+30.3</text>
            <rect x="220" y="192" width="28" height="11" rx="2" fill="#ef4444"/><text x="234" y="214" font-size="9.5" font-weight="700" fill="#b91c1c" text-anchor="middle">−3.1</text>
            <rect x="252" y="119" width="28" height="73" rx="2" fill="#004ea2"/><text x="266" y="113" font-size="10" font-weight="800" fill="#004ea2" text-anchor="middle">+25.9</text>
            <text x="234" y="230" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">2025년 연간</text>
            <text x="234" y="245" font-size="9.5" fill="#64748b" text-anchor="middle">(소호 순감)</text>
            <rect x="326" y="167" width="28" height="25" rx="2" fill="#94a3b8"/><text x="340" y="161" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">+8.7</text>
            <rect x="358" y="190" width="28" height="2" rx="1" fill="#f59e0b"/><text x="372" y="185" font-size="9.5" font-weight="700" fill="#b45309" text-anchor="middle">+0.3</text>
            <rect x="390" y="100" width="28" height="92" rx="2" fill="#c4362e"/><text x="404" y="93" font-size="10.5" font-weight="800" fill="#c4362e" text-anchor="middle">+32.6</text>
            <text x="372" y="224" font-size="10.5" font-weight="800" fill="#b91c1c" text-anchor="middle">★ '26.1H (반년)</text>
            <text x="372" y="240" font-size="9.5" font-weight="800" fill="#b91c1c" text-anchor="middle">(법인비중 78.4%!)</text>
          </svg>
          <p class="muted" style="font-size:11.5px;margin-top:6px">* 모든 연도에서 <b>법인기업 수치는 개인사업자(소호)를 100% 제외한 순수 법인(대기업+중소법인)</b> 기준입니다.</p>
        </div>
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>연도별 원화대출 잔액 순증과 비중 · 20개 일반은행</b>
            <small class="muted">FISIS 원장 확정</small>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">기간</th>
                  <th scope="col">총 순증합계</th>
                  <th scope="col">① 가계대출</th>
                  <th scope="col">② 소호</th>
                  <th scope="col">③ 법인(소호제외)¹</th>
                  <th scope="col">↳ 대기업 단독</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>2021년</td><td class="rr-num">+98.9조</td><td class="rr-num">+38.3조</td><td class="rr-num">+26.7조</td><td class="rr-num">+33.9조</td><td class="rr-num">+4.8조</td></tr>
                <tr><td>2022년 <small class="muted">(가계 순감)</small></td><td class="rr-num">+40.8조</td><td class="rr-num muted">−19.7조</td><td class="rr-num">+9.5조</td><td class="rr-num">+51.1조</td><td class="rr-num">+21.5조</td></tr>
                <tr><td>2023년 <small class="muted">(가계 순감)</small></td><td class="rr-num">+53.4조</td><td class="rr-num muted">−1.7조</td><td class="rr-num">+2.0조</td><td class="rr-num">+53.1조</td><td class="rr-num">+25.5조</td></tr>
                <tr><td>2024년</td><td class="rr-num">+86.2조</td><td class="rr-num">+34.0조</td><td class="rr-num">+3.1조</td><td class="rr-num">+49.1조</td><td class="rr-num">+22.3조</td></tr>
                <tr><td>2025년 <small class="muted">(소호 순감)</small></td><td class="rr-num">+53.2조</td><td class="rr-num"><b>+30.3조</b></td><td class="rr-num muted">−3.1조</td><td class="rr-num"><b>+25.9조</b></td><td class="rr-num">+12.9조</td></tr>
                <tr style="background:#f3f6fb">
                  <td><b>이전 5년 연평균</b></td>
                  <td class="rr-num"><b>+66.5조</b><br><small>(100%)</small></td>
                  <td class="rr-num"><b>+16.2조</b><br><small>(24.4%)</small></td>
                  <td class="rr-num"><b>+7.6조</b><br><small>(11.5%)</small></td>
                  <td class="rr-num" style="color:#004ea2"><b>+42.6조</b><br><small><b>(64.1%)</b></small></td>
                  <td class="rr-num"><b>+17.4조</b><br><small>(26.2%)</small></td>
                </tr>
                <tr class="rr-row-warn">
                  <td><b>★ 2026.1H 신규분</b></td>
                  <td class="rr-num"><b>+41.6조</b><br><small>(100%)</small></td>
                  <td class="rr-num"><b>+8.7조</b><br><small>(20.8% ↓)</small></td>
                  <td class="rr-num"><b>+0.3조</b><br><small>(0.8% 동결)</small></td>
                  <td class="rr-num rr-red"><b>+32.6조</b><br><small><b>(78.4% 집중!)</b></small></td>
                  <td class="rr-num rr-red"><b>+21.8조</b><br><small><b>(52.5%!)</b></small></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="muted" style="font-size:11.3px;margin-top:8px">③ 법인 대출은 기업자금대출에서 개인사업자대출을 뺀 잔액입니다. 대기업과 중소법인을 합산했습니다.</p>
        </div>
      </div>
      ${renderGrowthFundLoan(D?.nationalGrowthFundP5Loan2026)}
    </section>

    <section class="panel rr-section" data-rr-panel="4" id="rr-sec-4">
      <div class="panel-head"><div><div class="eyebrow">STEP 05 · 운용과 발행 총량</div><h2>선택지 ①·②는 기존 한도 안에서 어떤 위험을 바꾸나?</h2></div><span class="badge blue">05 / 09</span></div>
      <div class="rr-grid2">
        <article class="rr-inset"><h3>① 시장성 채권 등으로 자산 교체</h3>
          <p>채권은 호가와 거래시장이 있어 대체투자나 비시장성 대출보다 매각·담보 조달이 쉬울 수 있습니다. 채권 비중 증가만으로 전체 위험이 커진다고 판단할 근거는 약합니다.</p>
          <p><b>기존 관리 항목</b>은 매각 유동성, 듀레이션, 신용등급과 발행인 집중도입니다. 거래가 드문 장기·저신용 채권은 따로 살펴보되, 기존 한도 안의 교체라면 새로운 리스크 정책을 정할 사안은 제한적입니다.</p>
        </article>
        <article class="rr-inset"><h3>② 발행 확대 속도 조절</h3>
          <p>특판 참여를 줄이거나 순증을 늦추면 공격적으로 확대하는 경로보다 신규로 떠안을 자산 위험과 향후 차환 물량이 줄어듭니다. 기존 잔액은 만기별 상환·차환 계획에 따라 관리합니다.</p>
          <p><b>당사의 출발점</b>은 2026년 3분기 발행어음 ${fmt(m.kisNoteTril,2)}조 원, 발행한도 ${fmt(m.kisCapTril,2)}조 원, 소진율 ${fmt(m.kisUsagePct,1)}%입니다. 확대 속도를 조절하는 선택 자체에 별도 위험한도를 신설할 필요성은 낮습니다.</p>
        </article>
      </div>
      <p class="rr-emphasis">③은 잔액이 같아도 고객의 인출 가능 시점이 앞당겨집니다. 다음 단계에서는 먼저 조달비가 얼마나 줄어드는지, 이어서 어떤 자산으로 인출에 대비할지 살펴봅니다.</p>
    </section>

    <section class="panel rr-section" data-rr-panel="5" id="rr-sec-5">
      <div class="panel-head"><div><div class="eyebrow">STEP 06 · 선택지 ③의 조달 효과</div><h2>수시물 비중이 높아지면 전체 조달금리는 얼마나 낮아질까?</h2></div><span class="badge green">06 / 09</span></div>
      <div class="rr-grid2">
        <article class="rr-inset"><h3>발행어음 고시금리의 만기 차이</h3>
          <p>2026년 11월 13일 선발 4사 평균입니다. 당시 1년 약정금리와 수시물의 차이는 120bp였습니다.</p>
          <div class="rr-quote-chart" role="img" aria-label="수시 2.80%, 3개월 3.15%, 6개월 3.55%, 1년 4.00%">
          ${[['수시',2.80],['3개월',3.15],['6개월',3.55],['1년',4.00]].map(([tenor,rate])=>`<div><span>${tenor}</span><i style="width:${rate/4*100}%"></i><b>${fmt(rate)}%</b></div>`).join('')}
          </div>
          <p>기존 만기 구성에 비례해 줄일 때는 기간물 가중금리 3.63%를 적용합니다. 1~3개월 구간 대표금리 3.00%, 3~6개월 3.55%, 6~12개월 4.00%에 업권 만기 비중 9.6·16.7·20.0을 정규화해 가중한 예시입니다.</p>
          <p class="rr-source"><a href="#funding">단기 수익률곡선과 업권 만기 분포</a></p>
        </article>
        <article class="rr-inset" id="rr-demand-effect">${renderFundingEffect(sim)}</article>
      </div>
    </section>
    <section class="panel rr-section" data-rr-panel="6" id="rr-sec-6">
      <div class="panel-head"><div><div class="eyebrow">STEP 07 · 선택지 ③의 유동성 기준과 운용 효과</div><h2>수시물의 10%를 지키면서 외화국채를 어디까지 인정할까?</h2></div><span class="badge green">07 / 09</span></div>
      ${renderLiquidityBasis()}
      <h3 class="rr-sim-title">25조 원 규모의 예시로 보는 손익</h3>
      <p>아래 잔액과 금리차는 시나리오 입력값입니다. 수시물 비중을 바꾸면 앞 단계의 조달비와 아래의 운용차익이 함께 바뀝니다.</p>
      <div class="rr-sim-controls" aria-label="발행어음 조달·운용 시뮬레이션 입력">
        <label>발행어음 잔액 <input type="number" id="rr-note-total" min="1" max="100" step="0.01" value="${sim.totalTril}">조 원</label>
        <label>목표 수시물 비중 <input type="number" id="rr-target-dem" min="50" max="80" step="1" value="${sim.targetDem}">%</label>
        <label>외화국채 인정분 <input type="number" id="rr-fx-cap" min="0" max="3" step="0.5" value="${sim.fxCap}">%p</label>
        <label>현금 대비 연 순수익률 <input type="number" id="rr-fx-pickup" min="0" max="600" step="10" value="${sim.pickupBp}">bp</label>
        <button type="button" class="btn" id="rr-sim-reset">기본 예시 복원</button>
      </div>
      <div id="rr-sim-output">${renderSimSummaryHtml(sim)}</div>
    </section>
    <section class="panel rr-section" data-rr-panel="7" id="rr-sec-7">
      <div class="panel-head"><div><div class="eyebrow">STEP 08 · 인출 시점별 대응</div><h2>오늘 인출할 자금과 그다음 날 보충할 자금을 구분한다</h2></div><span class="badge blue">08 / 09</span></div>
      <div class="rr-steps-stack">
        <div class="rr-step-item"><div><small>당일 지급</small><strong>원화 현금성자산</strong></div><p>최소 7%를 당일 지급 가능한 원화 현금·예치금으로 확보합니다. 고객군별 일중·일간 최대 순유출, 거액 법인 고객의 동시 인출, 결제 마감 후 지급 수요와 대조합니다. 당일 예상 유출이 하한을 넘으면 필요한 만큼 원화 비중을 높입니다.</p></div>
        <div class="rr-step-item is-teal"><div><small>후속 보충</small><strong>적격 외화국채 최대 3%p</strong></div><p>담보로 제공하지 않은 유동성 높은 단기 국채 중 환헤지와 매각·레포·환전 경로가 확보된 물량에 한합니다. 시차·양국 휴일·증거금을 반영해 T+1~2 영업일에 원화를 받을 수 있는지 확인하고, 원화 환산 시가에 할인율을 적용합니다. 당일 지급 가능액에는 합산하지 않습니다.</p></div>
        <div class="rr-step-item is-gold"><div><small>스트레스 점검</small><strong>원화 비중 복원</strong></div><p>손익과 함께 실제 순유출액 및 현금화 소요시간을 시범 운용에서 기록합니다. 환전·결제 지연이나 유출 집중으로 당일 지급 여력이 부족해지면 외화국채 신규 인정을 중단하고 원화로 보충합니다. 법정 1·3개월 비율은 각각 별도로 산정합니다.</p></div>
      </div>
    </section>
    <section class="panel rr-section" data-rr-panel="8" id="rr-sec-8">
      <div class="panel-head"><div><div class="eyebrow">STEP 09 · 전제와 원자료</div><h2>어떤 숫자를 실측했고, 어떤 숫자를 바꿔 볼 수 있나?</h2></div><span class="badge">09 / 09</span></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>구분</th><th>해석 기준</th><th>원자료</th></tr></thead><tbody>
        <tr><th scope="row">정책·성장</th><td>2026년 11월 26일 기준금리 3.25%. STEP 02의 명목GDP와 실질 전기비는 지표·비교기간을 나눠 표시했습니다.</td><td><a href="https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&amp;menuNo=200643" target="_blank" rel="noopener">한국은행 기준금리</a> · <a href="https://ecos.bok.or.kr" target="_blank" rel="noopener">ECOS 국민계정</a></td></tr>
        <tr><th scope="row">과거 조달비</th><td>당사 분기 이자비용과 평균잔액으로 계산한 연환산 실효금리. 기준금리 +30bp는 전망용 근사치입니다.</td><td><a href="#ib-funding">FISIS SF321·SF325 분기 원천표</a> · 한국은행 기준금리 변경 이력</td></tr>
        <tr><th scope="row">수신 경쟁</th><td>2026년 3분기 어음·IMA 합계 ${fmt(m.totalQ3,2)}조 원은 공시 잔액, 2027년 말 ${fmt(m.total27,1)}조 원과 후발 5사 발행어음 순증 ${fmt(m.late5Delta,2)}조 원은 포털 전망입니다.</td><td><a href="#funding">수신 전망과 회사별 가정</a></td></tr>
        <tr><th scope="row">은행 여신</th><td>일반은행 원화대출 잔액 순증의 업종별 배분. 2026년 상반기 법인기업(개인사업자 제외) 비중 78.4%입니다.</td><td>금융감독원 FISIS 20개 일반은행 · 2020.4Q~2026.2Q</td></tr>
        <tr><th scope="row">유동성 제도</th><td>은행 기타예금 지준율 7%, 당사 수시물 내부 완충자산 10%, 증권사 법정 만기별 비율은 산정 목적과 분모가 다릅니다.</td><td><a href="https://www.bok.or.kr/portal/main/contents.do?menuNo=200297" target="_blank" rel="noopener">한국은행 지급준비제도</a> · <a href="?q=제4-102조의8#regulations" data-reg-jump>금융투자업규정 제4-102조의8 제6항</a></td></tr>
        <tr><th scope="row">손익 예시</th><td>발행어음 25조 원, 수시물 50%→60%, 현금 대비 연 400bp는 가정입니다. 순수익률은 환헤지·거래비용 차감 후 현금 대비 실제로 남는 금리차로 바꿔 입력합니다.</td><td>STEP 06~07 · 만기별 고시금리 2026년 11월 13일, 만기 비중 2026년 1분기</td></tr>
      </tbody></table></div>
      <div class="rr-foot-links"><a class="btn" href="#pension-risk">← 리스크점검 체크리스트로 돌아가기</a><a class="btn" href="#funding">수신 · NIM · 2027 전망</a></div>
    </section>
  </div>`;
}

export function bindRateResponseReport() {
  const root = document.getElementById('rate-response-report');
  if (!root) return;

  const overview = root.querySelector('#rr-rate-overview');
  const panels = [...root.querySelectorAll('[data-rr-panel]')];
  const stepBtns = [...root.querySelectorAll('[data-rr-step]')];
  const modeBtns = [...root.querySelectorAll('[data-rr-mode]')];
  const pager = document.getElementById('rr-slide-pager');
  const countEl = document.getElementById('rr-slide-count');

  let mode = 'linear';
  let activeIdx = 0;

  const syncView = () => {
    modeBtns.forEach(b => b.classList.toggle('active', b.dataset.rrMode === mode));
    stepBtns.forEach((b, i) => b.classList.toggle('active', i === activeIdx));
    overview.hidden = mode === 'slide' && activeIdx !== 0;
    if (pager) pager.hidden = mode !== 'slide';
    if (countEl) countEl.textContent = `${activeIdx + 1} / ${panels.length}`;
    panels.forEach((p, i) => {
      p.hidden = mode === 'slide' && i !== activeIdx;
    });
  };

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.rrMode;
      syncView();
    });
  });

  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeIdx = Number(btn.dataset.rrStep) || 0;
      syncView();
      if (mode === 'linear' && panels[activeIdx]) {
        const target = activeIdx === 0 ? overview : panels[activeIdx];
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  document.getElementById('rr-prev')?.addEventListener('click', () => {
    activeIdx = (activeIdx - 1 + panels.length) % panels.length;
    syncView();
  });
  document.getElementById('rr-next')?.addEventListener('click', () => {
    activeIdx = (activeIdx + 1) % panels.length;
    syncView();
  });

  const totalEl = root.querySelector('#rr-note-total');
  const targetEl = root.querySelector('#rr-target-dem');
  const fxEl = root.querySelector('#rr-fx-cap');
  const pickupEl = root.querySelector('#rr-fx-pickup');
  const controls = [totalEl, targetEl, fxEl, pickupEl];
  const recalc = () => {
    const sim = computeRateResponseSim({
      totalNoteTril: totalEl.value, targetDemandPct: targetEl.value,
      fxCapPct: fxEl.value, fxPickupBp: pickupEl.value
    });
    root.querySelector('#rr-demand-effect').innerHTML = renderFundingEffect(sim);
    root.querySelector('#rr-sim-output').innerHTML = renderSimSummaryHtml(sim);
  };
  controls.forEach(el => {
    el.addEventListener('input', recalc);
    el.addEventListener('change', () => {
      el.value = inputNumber(el.value, Number(el.defaultValue), Number(el.min), Number(el.max));
      recalc();
    });
  });
  root.querySelector('#rr-sim-reset').addEventListener('click', () => {
    controls.forEach(el => { el.value = el.defaultValue; });
    recalc();
  });
}

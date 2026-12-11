// Linear storyline & slide-mode report for '#rate-response':
// "2027년 상반기 금리 환경에 따른 발행어음 대응"
// Connects macro rates (BOK 3.25%, 4Q nominal GDP), 2027 market expansion (61.33T -> 89.0T),
// domestic bank corporate loan concentration (78.4%), 3 strategic options, and the 2-tier buffer plan.

const fmt = (n, d = 2) => Number(n).toLocaleString('ko-KR', {
  minimumFractionDigits: d,
  maximumFractionDigits: d
});

// Use the midpoint of the 1M and 3M quotes for the 1–3M bucket.
// The 3–6M and 6–12M buckets use the 6M and 1Y quotes. Weights are the 2026 Q1 shares.
const oneToThreeMonthRatePct = (2.85 + 3.15) / 2;
const weightedTermRatePct = (oneToThreeMonthRatePct * 9.6 + 3.55 * 16.7 + 4.00 * 20.0)
  / (9.6 + 16.7 + 20.0);

export const RATE_RESPONSE_DEFAULTS = Object.freeze({
  totalNoteTril: 24.47,
  baseDemandPct: 50,
  targetDemandPct: 60,
  bufferTotalPct: 10,
  fxCapPct: 3,
  fxPickupBp: 100,
  haircutPct: 5,
  weightedSpreadBp: (weightedTermRatePct - 2.80) * 100,
  oneYearSpreadBp: 120,
  cashDragBp: 100
});

export function computeRateResponseSim(raw = {}) {
  const cfg = { ...RATE_RESPONSE_DEFAULTS, ...raw };
  const totalTril = Math.max(1, Number(cfg.totalNoteTril) || 24.47);
  const baseDem = Math.min(90, Math.max(10, Number(cfg.baseDemandPct) || 50));
  const targetDem = Math.min(95, Math.max(baseDem, Number(cfg.targetDemandPct) ?? 60));
  const bufTotal = Math.min(30, Math.max(1, Number(cfg.bufferTotalPct) || 10));
  const fxCap = Math.min(bufTotal, Math.max(0, Number(cfg.fxCapPct) ?? 3));
  const krwFloor = Math.max(0, bufTotal - fxCap);
  const pickupBp = Math.min(300, Math.max(0, Number(cfg.fxPickupBp) ?? 100));
  const haircut = Math.min(30, Math.max(0, Number(cfg.haircutPct) ?? 5));

  const shiftedTril = totalTril * (targetDem - baseDem) / 100;
  const targetDemandTril = totalTril * targetDem / 100;
  const totalBufferEok = targetDemandTril * (bufTotal / 100) * 10000;
  const krwFloorEok = targetDemandTril * (krwFloor / 100) * 10000;
  const fxRecognizedEok = targetDemandTril * (fxCap / 100) * 10000;
  const fxMarketValueEok = haircut < 100 ? fxRecognizedEok / (1 - haircut / 100) : fxRecognizedEok;

  // 1T KRW * 1bp = 1 Eok KRW/yr
  const grossWeightedEok = shiftedTril * cfg.weightedSpreadBp;
  const grossOneYrEok = shiftedTril * cfg.oneYearSpreadBp;
  const extraCashDragEok = shiftedTril * (bufTotal / 100) * cfg.cashDragBp;

  const netShiftWeightedEok = grossWeightedEok - extraCashDragEok;
  const netShiftOneYrEok = grossOneYrEok - extraCashDragEok;

  const fxAddonEok = (fxRecognizedEok / 10000) * pickupBp;
  const combinedWeightedEok = netShiftWeightedEok + fxAddonEok;
  const combinedOneYrEok = netShiftOneYrEok + fxAddonEok;

  return {
    totalTril,
    baseDem,
    targetDem,
    bufTotal,
    fxCap,
    krwFloor,
    pickupBp,
    haircut,
    shiftedTril,
    targetDemandTril,
    totalBufferEok,
    krwFloorEok,
    fxRecognizedEok,
    fxMarketValueEok,
    grossWeightedEok,
    grossOneYrEok,
    extraCashDragEok,
    netShiftWeightedEok,
    netShiftOneYrEok,
    fxAddonEok,
    combinedWeightedEok,
    combinedOneYrEok,
    combinedWeightedBp: combinedWeightedEok / totalTril,
    combinedOneYrBp: combinedOneYrEok / totalTril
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

export function renderSimSummaryHtml(sim) {
  const stepRows = [50, 55, 60, 65].map(pct => {
    const r = computeRateResponseSim({
      totalNoteTril: sim.totalTril,
      baseDemandPct: sim.baseDem,
      targetDemandPct: Math.max(sim.baseDem, pct),
      bufferTotalPct: sim.bufTotal,
      fxCapPct: sim.fxCap,
      fxPickupBp: sim.pickupBp,
      haircutPct: sim.haircut
    });
    const isTarget = pct === Math.round(sim.targetDem);
    return `<tr class="${isTarget ? 'rr-row-hi' : ''}">
      <td><b>${pct}%</b> <small class="muted">(${fmt(r.fxRecognizedEok, 0)}억)</small></td>
      <td class="rr-num">+${fmt((r.fxRecognizedEok / 10000) * 50, 0)} / <b>+${fmt(r.fxAddonEok, 0)}</b> / +${fmt((r.fxRecognizedEok / 10000) * 132, 0)}억</td>
      <td class="rr-num"><b>+${fmt(r.combinedWeightedEok, 1)}억</b> <small class="muted">(+${fmt(r.combinedWeightedBp, 1)}bp)</small></td>
      <td class="rr-num rr-teal"><b>+${fmt(r.combinedOneYrEok, 1)}억</b> <small class="muted">(+${fmt(r.combinedOneYrBp, 1)}bp)</small></td>
    </tr>`;
  }).join('');

  const krwFlex = Math.max(1, sim.krwFloor);
  const fxFlex = Math.max(0.4, sim.fxCap);

  return `<div class="rr-grid2">
    <div class="rr-subcard">
      <div class="rr-subhead">
        <span class="rr-kicker">선택 시나리오 · 수시 비중 ${fmt(sim.targetDem, 0)}% 가정</span>
        <span class="badge amber">예시값 · 조정 가능</span>
      </div>
      <div class="rr-big-num">수시물 ${fmt(sim.targetDemandTril, 2)}조 원</div>
      <p class="muted" style="margin:4px 0 12px">유동성 보유기준 <b>${fmt(sim.bufTotal, 1)}%</b> = 총 <b>${fmt(sim.totalBufferEok / 10000, 2)}조 원 (${fmt(sim.totalBufferEok, 0)}억 원)</b> 유지</p>
      <div class="rr-split-bar" role="img" aria-label="원화 현금성 ${fmt(sim.krwFloor, 1)}%, 외화국채 ${fmt(sim.fxCap, 1)}% 구성">
        <div class="rr-split-krw" style="flex:${krwFlex}">원화 현금성 ≥ ${fmt(sim.krwFloor, 1)}%<span>약 ${fmt(sim.krwFloorEok / 10000, 2)}조 원 (T+0 즉시 대응)</span></div>
        <div class="rr-split-fx" style="flex:${fxFlex}">외화국채 ≤ ${fmt(sim.fxCap, 1)}%<span>최대 ${fmt(sim.fxRecognizedEok, 0)}억</span></div>
      </div>
      <div class="callout" style="margin:12px 0 0">
        <b>할인율(${fmt(sim.haircut, 0)}%) 적용 시 필요 외화국채 시가: 약 ${fmt(sim.fxMarketValueEok, 0)}억 원</b>
        <p>외화국채 단독 증익(${fmt(sim.fxRecognizedEok, 0)}억 × ${fmt(sim.pickupBp, 0)}bp): <b>연 +${fmt(sim.fxAddonEok, 1)}억 원</b> · 수시 전환(${fmt(sim.baseDem, 0)}➔${fmt(sim.targetDem, 0)}%) 결합 시 <b>연 +${fmt(sim.combinedWeightedEok, 1)}억 ~ +${fmt(sim.combinedOneYrEok, 1)}억 원</b></p>
      </div>
    </div>
    <div class="rr-subcard">
      <div class="rr-subhead">
        <b>단계별 수시물 비중 × 외화국채(${fmt(sim.fxCap, 1)}%) 결합 시 총 순이자이익</b>
        <small class="muted">출발 기준: 수시 ${fmt(sim.baseDem, 0)}% · 원화현금 ${fmt(sim.bufTotal, 0)}%</small>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">수시 비중 (외화한도)</th>
              <th scope="col">외화 단독 (+50/${fmt(sim.pickupBp, 0)}/132bp)</th>
              <th scope="col">비례 축소 결합</th>
              <th scope="col">★ 1년물 축소 결합</th>
            </tr>
          </thead>
          <tbody>${stepRows}</tbody>
        </table>
      </div>
      <p class="muted" style="font-size:11.5px;margin-top:8px">* 내부 수시 비중·유동성 기준·외화국채 한도는 대외 비공개 항목이므로 위 슬라이더에 사내 확정치를 넣어 즉시 재산출할 수 있습니다.</p>
    </div>
  </div>`;
}

export function renderRateResponseReport(D) {
  const m = deriveMarketGroups(D);
  const sim = computeRateResponseSim({ totalNoteTril: m.kisNoteTril });

  const stepTitles = [
    '01 스토리·선택지',
    '02 금리Flat·명목GDP',
    '03 27년시장·수신경쟁',
    '04 은행신규여신',
    '05 선택지①·③점검',
    '06 수시전환효과',
    '07 외화국채인정안',
    '08 2층방어·실행',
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
      <div class="rr-hero-eyebrow">2027년 상반기 · 한국투자증권 리스크점검 스토리라인 보고서</div>
      <h1>금리 환경에 따른 발행어음 대응</h1>
      <p class="rr-hero-sub">금리 Flat · 신규 인가사 수신 경쟁(${fmt(m.total27, 0)}조) · 은행 법인여신 쏠림(78.4%) 속 3대 선택지 비교 및 수시물·외화국채 점검</p>
      <div class="rr-hero-cols">
        <div>
          <span class="rr-hero-tag is-teal">① 조달 환경 (기준금리 3.25% · ${fmt(m.total27, 0)}조 수신경쟁)</span>
          <strong>한은 추가 인상('26.11.26, 3.25%) 및 후발 5사 진입(+${fmt(m.late5Delta, 1)}조)으로 단기 수신원가 고착 · 기간보상 소멸(~0bp)</strong>
        </div>
        <div>
          <span class="rr-hero-tag is-gold">② 운용 경쟁 (은행 신규여신 78.4% 법인 집중)</span>
          <strong>가계·소호 대출 억제로 은행 신규 자금 78.4%가 법인기업에 몰리며 당사 목표 여신 가산금리 압착</strong>
        </div>
        <div>
          <span class="rr-hero-tag is-blue">③ 현업 유인 &amp; 리스크점검 해법</span>
          <strong>영업부서 유인이 집중될 ‘수시물 확대 + 외화국채(≤3%) 인정’의 손익 효과와 2층 유동성 방어선 확립</strong>
        </div>
      </div>
      <div class="rr-hero-bar">
        <span><b>검토 결론</b> · 선택지 ①(자산 순차 교체)·③(특판 불참·외형 유지) 병행 하에, 수시물 확대 및 사내 버퍼 내 외화국채 ≤3% 인정 기준 설정</span>
        <strong>연 +${fmt(sim.combinedWeightedEok, 0)}억 ~ +${fmt(sim.combinedOneYrEok, 0)}억 원 (예시 기준)</strong>
      </div>
    </section>

    <!-- STEP 01 -->
    <section class="panel rr-section" data-rr-panel="0" id="rr-sec-0">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 01 · STORYLINE &amp; 3 STRATEGIC OPTIONS</div>
          <h2>NIM 하락 국면의 세 가지 선택지와 영업부서가 ‘수시물 확대’로 기우는 구조적 이유</h2>
        </div>
        <span class="badge blue">01 / 09</span>
      </div>
      <div class="rr-svg-box">
        <svg viewBox="0 0 1080 154" role="img" aria-label="단기금리 고착, 장기금리 제한, 목표 운용금리 압착이 금리 Flat과 NIM 하락을 유발해 3대 선택지로 이어지는 구조도">
          <rect width="1080" height="154" rx="8" fill="#f8fafd"/>
          <rect x="12" y="10" width="318" height="39" rx="6" fill="#fff" stroke="#fca5a5" stroke-width="1.5"/>
          <text x="24" y="34" font-size="11.2" font-weight="700" fill="#991b1b">① 단기금리 고착: 한은 3.25% + 신규사 진입(89조 수신경쟁)</text>
          <rect x="12" y="57" width="318" height="39" rx="6" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/>
          <text x="24" y="81" font-size="11.2" font-weight="700" fill="#1e3a8a">② 장기금리 상단제한: 전기비 성장둔화·내수부진·안전자산 선호</text>
          <rect x="12" y="104" width="318" height="39" rx="6" fill="#fff" stroke="#fcd34d" stroke-width="1.5"/>
          <text x="24" y="128" font-size="11.2" font-weight="700" fill="#92400e">③ 목표 운용금리 압착: 은행 신규여신 78.4% 법인 집중·정책펀드</text>
          <line x1="330" y1="30" x2="392" y2="72" stroke="#64748b" stroke-width="2"/>
          <line x1="330" y1="77" x2="392" y2="77" stroke="#64748b" stroke-width="2"/>
          <line x1="330" y1="124" x2="392" y2="82" stroke="#64748b" stroke-width="2"/>
          <rect x="392" y="41" width="146" height="72" rx="8" fill="#0f243e"/>
          <text x="465" y="71" font-size="15" font-weight="800" fill="#fff" text-anchor="middle">금리 Flat</text>
          <text x="465" y="94" font-size="10.8" fill="#93c5fd" text-anchor="middle">국고 3Y−1Y +11➔0bp</text>
          <polygon points="544,70 568,70 568,62 584,77 568,92 568,84 544,84" fill="#c4362e"/>
          <rect x="590" y="41" width="138" height="72" rx="8" fill="#fef2f2" stroke="#dc2626" stroke-width="2"/>
          <text x="659" y="73" font-size="15" font-weight="800" fill="#b91c1c" text-anchor="middle">NIM 하락</text>
          <text x="659" y="95" font-size="10.8" font-weight="700" fill="#7f1d1d" text-anchor="middle">기간·가산금리 축소</text>
          <line x1="728" y1="62" x2="778" y2="30" stroke="#64748b" stroke-width="1.8"/>
          <line x1="728" y1="77" x2="778" y2="77" stroke="#0f6e56" stroke-width="3.8"/>
          <line x1="728" y1="92" x2="778" y2="124" stroke="#64748b" stroke-width="1.8"/>
          <rect x="778" y="10" width="288" height="38" rx="6" fill="#fff" stroke="#93c5fd" stroke-width="1.5"/>
          <text x="790" y="33" font-size="11.2" font-weight="700" fill="#1e3a8a">선택지 ① [운용] 만기도래분 고금리 교체 (속도 느림)</text>
          <rect x="778" y="55" width="288" height="44" rx="6" fill="#e6f4ef" stroke="#0f6e56" stroke-width="2.4"/>
          <text x="790" y="74" font-size="11.4" font-weight="800" fill="#0f6e56">★ 선택지 ② [수신] 수시물 확대 + 외화국채(3%) 인정</text>
          <text x="790" y="91" font-size="10.3" font-weight="700" fill="#0f243e">➔ 영업부서의 즉각적 마진 방어 유인이 가장 크게 집중!</text>
          <rect x="778" y="106" width="288" height="38" rx="6" fill="#fff" stroke="#fcd34d" stroke-width="1.5"/>
          <text x="790" y="129" font-size="11.2" font-weight="700" fill="#92400e">선택지 ③ [총량] 금리 안정까지 덩치 유지 (추가이익 0원)</text>
        </svg>
      </div>
      <div class="rr-grid3" style="margin-top:14px">
        <article class="rr-opt-card is-blue">
          <div>
            <span class="rr-opt-kicker">선택지 ① · 운용 단 대응</span>
            <h3>만기 돌아오는 자산부터 고금리 교체</h3>
            <p>저금리 때 담은 자산 중 만기가 돌아오거나 팔기 쉬운 물량부터 금리가 오른 우량 회사채·기업여신(4.4%대)으로 꾸준히 갈아끼운다.</p>
          </div>
          <div class="rr-opt-foot">한계: 기존 대출 대부분이 만기(1.5~3년)에 묶여 있어 바꾸는 속도가 느림 (➔ STEP 05)</div>
        </article>
        <article class="rr-opt-card is-teal">
          <div>
            <span class="rr-opt-kicker">★ 선택지 ② · 수신 단 대응 (현업 핵심 유인)</span>
            <h3>수시물 비중 확대 &amp; 버퍼 유연화</h3>
            <p>① 자산 교체는 느리고 ③ 외형 유지는 추가 이익이 없으므로, <b>영업부서는 당장 이자비용이 줄어드는 수시물 확대(4.0%➔2.8%)와 외화국채(3%) 인정을 가장 강하게 원하게 된다.</b></p>
          </div>
          <div class="rr-opt-foot">리스크점검 과제: 손익 실익과 2층 유동성 안전장치 사전 확립 (➔ STEP 06~08)</div>
        </article>
        <article class="rr-opt-card is-gold">
          <div>
            <span class="rr-opt-kicker">선택지 ③ · 총량 단 대응</span>
            <h3>금리 안정까지 현재 덩치(외형) 유지</h3>
            <p>당사 한도는 이미 ${fmt(m.kisUsagePct, 1)}%(${fmt(m.kisNoteTril, 2)}조) 찼다. 연초 비싼 1년물 특판 경쟁에 끼어들지 않고 현재 잔액만 유지하며 버틴다.</p>
          </div>
          <div class="rr-opt-foot">한계: 손실 방어엔 맞지만 잔액이 그대로라 추가 이익은 0원 (➔ STEP 05)</div>
        </article>
      </div>
    </section>

    <!-- STEP 02 -->
    <section class="panel rr-section" data-rr-panel="1" id="rr-sec-1">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 02 · 거시 금리 환경 (한은 기준금리 3.25% &amp; 최근 4개 분기 명목 GDP)</div>
          <h2>명목 고성장으로 기준금리는 3.25%로 올랐으나, 내수·전기비 둔화로 기간 보상은 소멸됐다</h2>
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
    </section>

    <!-- STEP 03: NEW 2027 MARKET SIZE FORECAST & COMPETITOR FUNDING WAR -->
    <section class="panel rr-section" data-rr-panel="2" id="rr-sec-2">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 03 · 경쟁사 신규 등장과 수신 경쟁 (포털 2027년 시장 규모 예측 연동)</div>
          <h2>2027년 어음 순증(+${fmt(m.noteDelta, 1)}조)의 ${fmt(m.late5SharePct, 0)}%가 후발·신규 5사 물량이라 연초 수신 경쟁이 불가피하다</h2>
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
            <b>조달금리 하방경직성의 두 번째 원인: 신규 진입발 수신 전쟁</b>
            <p>한은 기준금리(3.25%)에 더해, <b>후발·신규 5사가 1년여 만에 +${fmt(m.late5Delta, 2)}조 원(현재 잔액의 5.4배)을 새로 모집해야 하므로</b> 초기 고객 유치용 고금리 특판 경쟁이 벌어지며 업권 전반의 수신 원가가 쉽게 내려오지 않습니다.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- STEP 04: BANK CORPORATE LOAN CONCENTRATION -->
    <section class="panel rr-section" data-rr-panel="3" id="rr-sec-3">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 04 · 운용 단 경쟁 심화 (국내 20개 일반은행 신규 원화대출 FISIS 확정 원장)</div>
          <h2>가계(20.8%)와 소호(0.8%)가 막히자, 2026년 은행 신규 여신의 78.4%가 ‘법인기업’에 쏟아졌다</h2>
        </div>
        <span class="badge amber">04 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>일반은행(20개사) 신규 원화대출 순증액 비교 (단위: 조 원)</b>
            <span class="badge blue">개인사업자 완전 분리</span>
          </div>
          <svg viewBox="0 0 460 255" class="rr-chart-svg" role="img" aria-label="은행권 신규 원화대출 중 개인사업자를 제외한 순수 법인기업 비중이 5년 평균 64.1%에서 2026년 상반기 78.4%로 상승">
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
            <b>연도별 신규 원화대출 순증액(Flow) 및 비중 명세 (20개 시중·지역은행)</b>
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
          <p class="muted" style="font-size:11.3px;margin-top:8px">¹ <b>산출 기준:</b> ③ 법인(소호 제외) = 기업자금대출 − 개인사업자대출 = 대기업 + 중소법인. 국민성장펀드(150조) 저리 자금까지 가세해 목표 기업여신 스프레드를 압착합니다.</p>
        </div>
      </div>
    </section>

    <!-- STEP 05: EASY CHECK FOR OPTION 1 & OPTION 3 -->
    <section class="panel rr-section" data-rr-panel="4" id="rr-sec-4">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 05 · 다른 두 선택지(①·③)의 현실적 한계 점검</div>
          <h2>① 자산 교체는 ‘속도가 느리고’, ③ 외형 유지는 ‘추가 이익이 0원’이라 현업은 ②번에 매달린다</h2>
        </div>
        <span class="badge blue">05 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard" style="border-top:3.5px solid #004ea2">
          <div class="rr-subhead">
            <b style="color:#004ea2">선택지 ① · 저금리 자산을 팔고 고금리 자산으로 갈아끼우기</b>
            <span class="badge blue">판정: 시간이 걸림 ⏳</span>
          </div>
          <h3 style="font-size:16px;margin:2px 0 8px">금리는 올랐지만, 당장 갈아끼울 수 있는 물량이 적다</h3>
          <svg viewBox="0 0 540 196" class="rr-chart-svg" role="img" aria-label="24.5조 운용자산 중 유동성 의무보유분과 기존 만기 대출이 묶여 매달 만기 도래분만 교체 가능">
            <rect width="540" height="196" rx="6" fill="#fff" stroke="#e2e8f0"/>
            <rect x="12" y="10" width="516" height="30" rx="5" fill="#eff6ff" stroke="#bfdbfe"/>
            <text x="270" y="29" font-size="11" font-weight="700" fill="#1e3a8a" text-anchor="middle">신규 투자금리는 상승함: 우량 회사채(AA- 3년) 3.29%('25말) ➔ 4.43%(현재, +1.14%p↑)</text>
            <text x="14" y="59" font-size="11.2" font-weight="700" fill="#334155">하지만 당사 발행어음 운용자산(${fmt(m.kisNoteTril, 1)}조)을 뜯어보면 대부분 묶여 있음:</text>
            <rect x="12" y="69" width="132" height="60" rx="4" fill="#64748b"/>
            <text x="78" y="95" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">유동성 의무보유</text>
            <text x="78" y="114" font-size="9.5" fill="#e2e8f0" text-anchor="middle">(인출대비 현금·묶임)</text>
            <rect x="148" y="69" width="264" height="60" rx="4" fill="#0f243e"/>
            <text x="280" y="95" font-size="11.3" font-weight="700" fill="#fff" text-anchor="middle">기존 기업대출 · 채권 (만기 1.5~3년)</text>
            <text x="280" y="114" font-size="9.6" fill="#cbd5e1" text-anchor="middle">(만기 전 회수 불가 · 채권 중도매각 시 손실)</text>
            <rect x="416" y="69" width="112" height="60" rx="4" fill="#0f6e56"/>
            <text x="472" y="95" font-size="11.3" font-weight="800" fill="#fff" text-anchor="middle">만기 도래분</text>
            <text x="472" y="114" font-size="10" font-weight="700" fill="#ccfbf1" text-anchor="middle">(일부만 교체!)</text>
            <rect x="12" y="141" width="516" height="42" rx="5" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="270" y="167" font-size="11.3" font-weight="800" fill="#0f243e" text-anchor="middle">👉 매달 만기가 돌아오는 ‘일부 물량’만 천천히 갈아타기 가능 (상반기 즉시 방어엔 역부족)</text>
          </svg>
          <p style="font-size:12.5px;line-height:1.55;margin-top:8px">
            • <b style="color:#004ea2">👍 좋은 점:</b> 만기가 돌아오는 단기 자산부터 4.4%대 우량 여신으로 갈아끼우면 서서히 수익성이 좋아짐.<br>
            • <b style="color:#b91c1c">👎 한계점:</b> 기존 대출은 만기에 묶여 있고(채권은 중도 매각 시 손실), 새 딜도 은행(STEP 04)과 경쟁이 심해 <b>당장 상반기 마진 하락을 다 메울 수 없음.</b>
          </p>
        </div>

        <div class="rr-subcard" style="border-top:3.5px solid #b45309">
          <div class="rr-subhead">
            <b style="color:#b45309">선택지 ③ · 금리 안정될 때까지 현재 덩치(외형) 유지하기</b>
            <span class="badge amber">판정: 추가 이익 0원 🛡️</span>
          </div>
          <h3 style="font-size:16px;margin:2px 0 8px">특판 경쟁 불참이 맞지만, 잔액이 그대로라 더 벌리는 돈이 없다</h3>
          <svg viewBox="0 0 540 196" class="rr-chart-svg" role="img" aria-label="당사 한도 소진율 90.3% 포화 및 2023년 초 고금리 특판 역풍 사례 비교">
            <rect width="540" height="196" rx="6" fill="#fff" stroke="#e2e8f0"/>
            <text x="14" y="23" font-size="11.2" font-weight="700" fill="#334155">① 어차피 발행어음 한도가 90% 찼음 ('26.3Q 공시, 남은 여유 ${fmt(m.kisCapTril - m.kisNoteTril, 1)}조뿐)</text>
            <text x="14" y="49" font-size="11" font-weight="700" fill="#0f243e">당사 (한투)</text>
            <rect x="96" y="33" width="430" height="24" rx="4" fill="#e2e8f0"/>
            <rect x="96" y="33" width="388" height="24" rx="4" fill="#004ea2"/>
            <text x="290" y="49" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">${fmt(m.kisUsagePct, 1)}% 이미 사용 중 (${fmt(m.kisNoteTril, 1)}조 / 한도 ${fmt(m.kisCapTril, 1)}조)</text>
            <text x="14" y="78" font-size="11" font-weight="700" fill="#64748b">후발 5사</text>
            <rect x="96" y="63" width="430" height="22" rx="4" fill="#f1f5f9"/>
            <rect x="96" y="63" width="28" height="22" rx="4" fill="#94a3b8"/>
            <text x="134" y="78" font-size="10.6" font-weight="700" fill="#475569">평균 6% 미만 사용 (한도 여유 71조 ➔ 금리 출혈 경쟁 불필요)</text>
            <line x1="12" y1="96" x2="528" y2="96" stroke="#e2e8f0" stroke-width="1"/>
            <text x="14" y="116" font-size="11.2" font-weight="700" fill="#334155">② 금리 고점 때 비싼 ‘1년 특판’을 받으면 이듬해 부메랑이 됨 ('23년 초 실제 사례)</text>
            <rect x="12" y="126" width="250" height="58" rx="6" fill="#f8fafc" stroke="#cbd5e1"/>
            <text x="137" y="147" font-size="10.8" font-weight="700" fill="#475569" text-anchor="middle">'23년 초 시장금리 (1년물)</text>
            <text x="137" y="173" font-size="13.3" font-weight="800" fill="#0f6e56" text-anchor="middle">5.2% ➔ 4.0%로 금방 하락 ↓</text>
            <rect x="278" y="126" width="250" height="58" rx="6" fill="#fef2f2" stroke="#fca5a5"/>
            <text x="403" y="147" font-size="10.8" font-weight="700" fill="#991b1b" text-anchor="middle">'23년 초 당사 조달금리 (특판 여파)</text>
            <text x="403" y="173" font-size="13.3" font-weight="800" fill="#b91c1c" text-anchor="middle">4.29%로 거꾸로 상승 ↑ (역풍)</text>
          </svg>
          <p style="font-size:12.5px;line-height:1.55;margin-top:8px">
            • <b style="color:#b45309">👍 좋은 점:</b> 연초 비싼 1년 특판 경쟁에 불참하고 외형만 유지하면, 비싼 이자에 1년간 묶이는 실수를 막음.<br>
            • <b style="color:#b91c1c">👎 한계점:</b> 다만 잔액(${fmt(m.kisNoteTril, 1)}조)을 늘리지 않는 <b>‘방어 전략’이라서, 덩치 확대로 늘어나는 추가 이익은 ‘0원’임.</b>
          </p>
        </div>
      </div>
      <div class="rr-bridge-bar">
        <b>점검 결론</b> · ① 자산 갈아끼우기는 <span>시간이 걸리고</span>, ③ 외형 유지는 <span>추가 이익이 0원</span>임 ➔ 결국 영업부서는 당장 이번 달부터 이자비용이 줄어드는 <strong>★ 선택지 ② (비싼 기간물 4.0% ➔ 싼 수시물 2.8% 전환)</strong>를 최우선 요구하게 됨!
      </div>
    </section>

    <!-- STEP 06: DEMAND NOTE SHIFT ALONE -->
    <section class="panel rr-section" data-rr-panel="5" id="rr-sec-5">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 06 · 선택지 ②-A (수시물 비중 10%p 확대 단독 효과)</div>
          <h2>국고채는 누웠지만 발행어음 커브는 가파르다(+120bp) — 수시 전환만으로도 연 +179억 ~ +269억</h2>
        </div>
        <span class="badge green">06 / 09</span>
      </div>
      <div class="rr-grid2">
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>선발 4사 발행어음 고시 커브 vs 국고채</b>
            <span class="badge blue">1Y − 수시 = +120bp</span>
          </div>
          <svg viewBox="0 0 460 220" class="rr-chart-svg" role="img" aria-label="발행어음 수시 2.80%, 3개월 3.15%, 6개월 3.55%, 1년 4.00%로 +120bp 경사 유지">
            <rect width="460" height="220" rx="8" fill="#fff"/>
            <line x1="46" y1="184" x2="428" y2="184" stroke="#64748b" stroke-width="1.3"/>
            <polyline fill="none" stroke="#94a3b8" stroke-width="2.2" stroke-dasharray="5 3" points="80,132 185,123 290,115 395,110"/>
            <text x="344" y="128" font-size="10.5" font-weight="700" fill="#64748b">국고채 (평탄)</text>
            <polyline fill="none" stroke="#004ea2" stroke-width="3.8" points="80,164 185,130 290,94 395,52"/>
            <circle cx="80" cy="164" r="5.5" fill="#0f6e56"/><text x="80" y="149" font-size="11" font-weight="800" fill="#0f6e56" text-anchor="middle">2.80%</text>
            <circle cx="185" cy="130" r="4.8" fill="#004ea2"/><text x="185" y="116" font-size="10.5" font-weight="700" fill="#004ea2" text-anchor="middle">3.15%</text>
            <circle cx="290" cy="94" r="4.8" fill="#004ea2"/><text x="290" y="80" font-size="10.5" font-weight="700" fill="#004ea2" text-anchor="middle">3.55%</text>
            <circle cx="395" cy="52" r="5.5" fill="#c4362e"/><text x="395" y="38" font-size="11.5" font-weight="800" fill="#c4362e" text-anchor="middle">4.00%</text>
            <text x="80" y="205" font-size="11" font-weight="700" fill="#334155" text-anchor="middle">수시</text>
            <text x="185" y="205" font-size="11" font-weight="700" fill="#334155" text-anchor="middle">3개월</text>
            <text x="290" y="205" font-size="11" font-weight="700" fill="#334155" text-anchor="middle">6개월</text>
            <text x="395" y="205" font-size="11" font-weight="700" fill="#334155" text-anchor="middle">1년</text>
          </svg>
          <p class="muted" style="font-size:11.3px;margin-top:6px">* '26.11.13 고시 커브 기준이며, 기준금리 인상분이 전 만기에 평행 반영되어도 만기 간 금리차(83bp / 120bp)는 동일하게 작동합니다.</p>
        </div>
        <div class="rr-subcard">
          <div class="rr-subhead">
            <b>수시물 50% ➔ 60% 예시 (${fmt(m.kisNoteTril * 0.1, 2)}조 전환, 현금성 10% 보유 유지)</b>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">대체하는 기간물 구분</th>
                  <th scope="col">만기 금리차</th>
                  <th scope="col">조달이자 절감</th>
                  <th scope="col">현금보유 비용¹</th>
                  <th scope="col">순이자이익 증가</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><b>기간물 전 구간 비례 축소</b><br><small class="muted">기간물 가중 3.63% ➔ 수시 2.80%</small></td>
                  <td class="rr-num">83.0bp</td>
                  <td class="rr-num"><b>+${fmt(sim.grossWeightedEok, 1)}억</b></td>
                  <td class="rr-num muted">−${fmt(sim.extraCashDragEok, 1)}억</td>
                  <td class="rr-num rr-teal"><b>+${fmt(sim.netShiftWeightedEok, 1)}억 (+7.3bp)</b></td>
                </tr>
                <tr class="rr-row-hi">
                  <td><b>★ 1년물 차환분 선택 축소</b><br><small class="muted">1년물 4.00% ➔ 수시 2.80% (선택지 ③ 결합)</small></td>
                  <td class="rr-num">120.0bp</td>
                  <td class="rr-num"><b>+${fmt(sim.grossOneYrEok, 1)}억</b></td>
                  <td class="rr-num muted">−${fmt(sim.extraCashDragEok, 1)}억</td>
                  <td class="rr-num rr-teal"><b>+${fmt(sim.netShiftOneYrEok, 1)}억 (+11.0bp)</b></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="callout" style="margin:12px 0 0">
            <b>업권 실증 비교</b>
            <p>금감원 국회 제출 업권 전체 3개월 이하 비중은 <b>63.4%</b>('26.1Q 말)이며, FISIS '26.2Q에서도 기간물 비중이 높은 후발사(키움 3.29% · 하나 3.05%) 대비 당사 실효금리(2.66%)가 뚜렷한 원가 우위를 보입니다.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- STEP 07: INTERACTIVE FOREIGN SOVEREIGN BUFFER SIMULATOR -->
    <section class="panel rr-section" data-rr-panel="6" id="rr-sec-6">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 07 · 선택지 ②-B (수시물 유동성 버퍼 내 외화국채 인정 시뮬레이터)</div>
          <h2>사내 유동성 총량 기준은 지키고, 외화국채 인정으로 현금성 수익 드래그(Cash Drag)를 보전한다</h2>
        </div>
        <span class="badge green">07 / 09</span>
      </div>
      <div class="rr-sim-controls" aria-label="내부 시뮬레이션 변수 조정">
        <label>목표 수시 비중 <input type="number" id="rr-target-dem" min="50" max="80" step="5" value="${sim.targetDem}"> %</label>
        <label>유동성 보유기준 <input type="number" id="rr-buf-total" min="5" max="20" step="1" value="${sim.bufTotal}"> %</label>
        <label>외화국채 인정한도 <input type="number" id="rr-fx-cap" min="0" max="10" step="0.5" value="${sim.fxCap}"> %</label>
        <label>환헤지 후 순픽업 <input type="number" id="rr-fx-pickup" min="20" max="200" step="10" value="${sim.pickupBp}"> bp</label>
        <button type="button" class="btn" id="rr-sim-reset">예시 기본값 복원 ↺</button>
      </div>
      <div id="rr-sim-output">${renderSimSummaryHtml(sim)}</div>
    </section>

    <!-- STEP 08: 2-TIER WATERFALL & PILOT ROADMAP -->
    <section class="panel rr-section" data-rr-panel="7" id="rr-sec-7">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 08 · 리스크 통제 장치 (결제시차 해법 및 3단계 파일럿 실행안)</div>
          <h2>당일 인출은 ‘원화 7%’가 즉시 막고, ‘외화국채 3%’는 T+1~2일 금고를 재충전한다</h2>
        </div>
        <span class="badge blue">08 / 09</span>
      </div>
      <div class="callout" style="margin-top:0">
        <b>스트레스 실증 근거 (FISIS 분기 원장)</b> · '22.4Q 레고랜드 사태 당시 당사 발행어음의 <b>90일 누적 순유출은 −7.8%(−0.93조 원)</b>였습니다. 일중·당일(T+0) 고객 인출은 <b>원화 순수현금(예시 7%, 약 1.03조 원)</b>만으로 즉시 지급하고, 미·일 단기국채(예시 3%, 4,405억 원)는 <b>T+1~T+2일 내 소진 현금을 복원하는 2차 재충전 버퍼</b>로 분리 설계합니다.
      </div>
      <div class="rr-steps-stack">
        <div class="rr-step-item is-blue">
          <div><small>1단계 · 사전 적격 심사</small><strong>T+1~2 원화 회수 확약</strong></div>
          <p><b>미담보(Unencumbered) 미국·일본 단기국채(잔존 1~2년 이하, 바젤 Level 1 HQLA) + 100% FX Swap 환헤지</b> 물량에 한합니다. 해외 Repo/현물매각 및 원화 전환 한도·양국 휴일 결제 마감을 대조해 <b>T+1~T+2 영업일 내 원화 입금 경로가 확인된 금액</b>만 산입합니다.</p>
        </div>
        <div class="rr-step-item is-teal">
          <div><small>2단계 · 시범 운용 (파일럿)</small><strong>수시 +5%p 구간 우선 시험</strong></div>
          <p>원화 현금성 하한(예시 7%)을 선확보하고, 외화국채는 <b>원화 환산 시가 할인율(5~10%)과 환헤지 증거금 소요</b>를 차감해 인정합니다. 수시물 +5%p 확대 구간을 먼저 시범 가동해 고객 이탈률·법인 집중도(Top-20 캡)·실현 순마진을 월별 점검한 뒤 본 확대를 결정합니다.</p>
        </div>
        <div class="rr-step-item is-gold">
          <div><small>3단계 · 위기 시 자동 복원</small><strong>이상 징후 시 원화 복귀</strong></div>
          <p>주간 수시물 순유출이 3%를 초과하거나 단기자금·외환스왑 경색(CP−CD &gt; 70bp 또는 원화 전환 지연) 발생 시, 외화국채 버퍼 인정을 즉시 중단하고 만기·롤오버 도래분부터 원화 현금성 자산으로 보충합니다.</p>
        </div>
      </div>
      <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <span class="muted" style="font-size:12px"><b>법규 경계:</b> 법정 단기금융업무 유동성비율(1·3개월 각 100% 이상)은 별도 준수하며, 본 안은 사내 수시물 관리기준 내 구성 제안입니다.</span>
        <a class="reg-internal-link" href="?q=제4-102조의8#regulations" data-reg-jump>규정모음집 · 제4-102조의8⑥ 확인 →</a>
      </div>
    </section>

    <!-- STEP 09: FORMULAS & VERIFIED SOURCES -->
    <section class="panel rr-section" data-rr-panel="8" id="rr-sec-8">
      <div class="panel-head">
        <div>
          <div class="eyebrow">STEP 09 · 계산 전제와 원자료 출처 구분</div>
          <h2>확정 관측 사실(기준금리 3.25% · 27E 89조 전망 · FISIS 원장)과 내부 시뮬레이션 변수를 구분한다</h2>
        </div>
        <span class="badge">09 / 09</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">구분</th>
              <th scope="col">적용 지표 및 확정 수치</th>
              <th scope="col">출처 및 기준일</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b style="color:#c4362e">통화 · 성장</b></td>
              <td>한국은행 기준금리 <b>3.25%</b> (+25bp 인상) · 명목 GDP YoY '25.4Q +6.0% ➔ '26.1Q +17.1% ➔ 2Q +26.4% ➔ 3Q +29.7%</td>
              <td>'26.11.26 금통위 의결 · 한은 국민소득(잠정)·ECOS</td>
            </tr>
            <tr>
              <td><b style="color:#c4362e">수신 경쟁</b></td>
              <td>'26.3Q <b>${fmt(m.totalQ3, 2)}조</b> ➔ '27E <b>${fmt(m.total27, 1)}조</b> (어음 ${fmt(m.noteQ3, 2)}➔${fmt(m.note27, 1)}조, 후발·신규 5사 순증 +${fmt(m.late5Delta, 2)}조·${fmt(m.late5SharePct, 1)}%)</td>
              <td>OpenDART '26.3Q 분기보고서 · 포털 2027E 전망 모형</td>
            </tr>
            <tr>
              <td><b style="color:#004ea2">은행 여신</b></td>
              <td>'26.1H 순증 +41.6조 중 <b>법인기업(개인사업자 제외) 78.4%</b>(대기업 52.5%), 가계 20.8%, 소호 0.8% ('21~'25 평균 법인 64.1%)</td>
              <td>금융감독원 FISIS 20개 일반은행 원화대출 원장('20.4Q~'26.2Q)</td>
            </tr>
            <tr>
              <td><b style="color:#004ea2">당사 · 업권</b></td>
              <td>한투 어음 <b>${fmt(m.kisNoteTril, 2)}조</b>(한도소진 ${fmt(m.kisUsagePct, 1)}%) · '22.4Q 90일 유출 −7.8% · '23.1Q 실효금리 4.29% · 업권 ≤3M 비중 63.4%</td>
              <td>OpenDART '26.3Q 별도 · FISIS 42분기 원장 · 금감원 국회제출</td>
            </tr>
            <tr style="background:#fffbf2">
              <td><b style="color:#b45309">내부 입력값</b></td>
              <td>수시 비중(50➔60%), 유동성 보유기준(10%), 외화국채 한도(3%), 순픽업(+100bp), 헤어컷(5%)은 <b>시뮬레이션 예시값</b></td>
              <td>STEP 07 입력창에서 사내 확정치·실행 스왑호가로 즉시 재산출</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="margin-top:16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <a class="btn" href="#pension-risk">← 리스크점검 체크리스트로 돌아가기</a>
        <a class="btn primary" href="#funding">수신 · NIM · 2027 시장 전망 대시보드 보기 →</a>
      </div>
    </section>
  </div>`;
}

export function bindRateResponseReport(D) {
  const root = document.getElementById('rate-response-report');
  if (!root) return;

  const kisNoteTril = (D?.promNoteDart202609 || []).find(r => r.key === 'kis')?.promNoteTril ?? 24.47;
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
        panels[activeIdx].scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  // Bind live simulator controls in STEP 07
  const targetEl = document.getElementById('rr-target-dem');
  const bufEl = document.getElementById('rr-buf-total');
  const fxEl = document.getElementById('rr-fx-cap');
  const pickupEl = document.getElementById('rr-fx-pickup');
  const outEl = document.getElementById('rr-sim-output');

  const recalc = () => {
    if (!outEl) return;
    const sim = computeRateResponseSim({
      totalNoteTril: kisNoteTril,
      targetDemandPct: Number(targetEl?.value ?? 60),
      bufferTotalPct: Number(bufEl?.value ?? 10),
      fxCapPct: Number(fxEl?.value ?? 3),
      fxPickupBp: Number(pickupEl?.value ?? 100)
    });
    outEl.innerHTML = renderSimSummaryHtml(sim);
  };

  [targetEl, bufEl, fxEl, pickupEl].forEach(el => el?.addEventListener('input', recalc));
  document.getElementById('rr-sim-reset')?.addEventListener('click', () => {
    if (targetEl) targetEl.value = '60';
    if (bufEl) bufEl.value = '10';
    if (fxEl) fxEl.value = '3';
    if (pickupEl) pickupEl.value = '100';
    recalc();
  });
}

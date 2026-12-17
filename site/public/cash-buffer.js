import {reportNavigation, bindReportNavigation} from './report-navigation.js';
import {riskByline} from './risk-byline.js';
import {RATE_RESPONSE_DEFAULTS, dailyFunding, decemberFunding, currentBuffer, fundingAmount} from './rate-response.js';

export const cashBufferStatus = '<span class="cb-review-status">검토중</span>';

const steps = [
  '01 제도·규제 비교', '02 뱅크런·지준 진화사', '03 5대 산정 이론',
  '04 당사 데이터 대입', '05 6대 적용 케이스', '06 점검항목·원자료'
];

function section(i, title, body) {
  return `<section class="panel rr-section cb-step" data-rr-panel="${i}" aria-labelledby="cb-step-${i}">
    <div class="cb-kicker">STEP ${steps[i].replace(' ', ' · ')}</div>
    <h2 id="cb-step-${i}" tabindex="-1">${title}</h2>${body}
  </section>`;
}

// The two inputs and two settlement windows have the same labels on narrow screens.
const flow = [
  ['확정 일정', '만기상환 · 청약 확정분', '사전 적립'],
  ['비예측 인출', '개인 CMA · 법인 · 고액', '집중도 점검'],
  ['T+0  당일 지급', '인출 시각까지 입금된 원화', '즉시 사용'],
  ['T+1~2  후속 보충', '매각 · 환전 후 원화 입금', '당일 제외']
];

function almReview() {
  const {totalEok, krwEok, fxEok}=currentBuffer();
  const d=dailyFunding.decreases;
  const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('ko-KR');
  const outflows=[['감소일 평균',-d.mean],['정규분포 99% 가정',d.normal99],['15번째',-d.fifteenth],['10번째',-d.tenth],['3번째',-d.third],['최대',-d.largest]];
  const groups=[
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/19617/000162828026069523/jpm-20260930.htm\" target=\"_blank\" rel=\"noopener noreferrer\">JPMorgan Chase</a>","113%","매일 내부 스트레스 검사를 하고 시장 이벤트가 발생하면 다시 계산해 조달계획에 반영합니다."],
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/70858/000007085826000548/bac-20260930.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Bank of America</a> · <a href=\"https://www.sec.gov/Archives/edgar/data/70858/000007085826000157/bac-20251231.htm\" target=\"_blank\" rel=\"noopener noreferrer\">비상조달계획</a>","113%","충격 단계별로 조달 수단과 보고 절차를 정합니다. 만기 상환과 담보 납부가 동시에 생기는 상황을 봅니다."],
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/831001/000083100126000056/c-20260930.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Citigroup</a>","114%","주요 법인·자회사와 국가별로 30일 스트레스를 계산합니다. 다른 법인에 이전할 수 없는 여유 자산은 구분해 공시합니다."],
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/886982/000088698226000532/gs-20260930.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Goldman Sachs</a>","132%","장중 유동성을 별도로 계산합니다. 30일 모형에는 신용등급 두 단계 하락, 조달시장 위축과 추가 담보 요구를 반영합니다."],
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/895421/000089542126000293/ms-20260930.htm\" target=\"_blank\" rel=\"noopener noreferrer\">Morgan Stanley</a> · <a href=\"https://www.sec.gov/Archives/edgar/data/895421/000089542126000086/ms-20251231.htm\" target=\"_blank\" rel=\"noopener noreferrer\">내부 자금가격</a>","133%","자산 예상 보유기간 이상으로 조달 만기를 확보하는 것을 목표로 삼습니다. 자산의 만기와 금리 특성에 따라 부서별 이자비용을 배분합니다."],
    ["<a href=\"https://www.sec.gov/Archives/edgar/data/1610520/000161052026000106/edgar3q26ubsgroup.htm\" target=\"_blank\" rel=\"noopener noreferrer\">UBS Group</a>","178.7%","평균 고유동성자산이 175억 달러 줄었지만 순유출액도 114억 달러 줄어 LCR은 1.4%p 상승했습니다. 자산과 지급액을 함께 봐야 합니다."],
    ["<a href=\"https://www.hsbc.com/-/files/hsbc/investors/hsbc-results/2026/3q/pdfs/hsbc-holdings-plc/261103-hsbc-holdings-plc-pillar-3-disclosures-at-30-september-2026-english.pdf\" target=\"_blank\" rel=\"noopener noreferrer\">HSBC Holdings</a>","132%","스트레스 때의 외환스왑 거래 가능 규모를 통화별로 점검합니다. 법인 간 자금 이전 제약으로 평균 고유동성자산에서 1,440억 달러를 차감했습니다."]
  ];
  return `<div class="cb-refs cb-alm-data">
    <details open><summary>조달비용 · 1조 원을 90일물과 수시물로 바꾸면</summary>
      <p>12월 2일 적용 <a href="https://securities.koreainvestment.com/main/customer/notice/Notice.jsp?cmd=TF04ga000002&amp;num=48103" target="_blank" rel="noopener noreferrer">한국투자증권 고시금리</a>에서 수시·CMA와 7~90일물은 개인 연 3.10%, 법인 연 2.95%로 같습니다. 비교 기준은 개인 1년물 연 4.15%입니다. 1조 원은 계산 예시입니다.</p>
      <div class="cb-columns">
        <div class="cb-example"><h3>90일물 · 첫 90일 25.89억 원 절감</h3>
          <p>1조 원 × 1.05%p × 90/365입니다. 중도해지 없이 단리로 계산하면 남은 275일의 평균 차환금리가 <b>연 4.49%</b>일 때 1년물과 비용이 같습니다. 차환비용 10억 원을 더하면 손익분기 금리는 <b>연 4.36%</b>로 낮아집니다.</p></div>
        <div class="cb-example"><h3>수시물 · 우대 전 연 65억 원 절감</h3>
          <p>연간 이자 105억 원을 아끼고 추가 원화 1,000억 원 보유에 따른 기회비용 40억 원을 뺍니다. 운용수익률과 현금수익률 차이는 연 4%p, 총수신은 25조 원으로 고정합니다. 수시물 비중은 47%에서 51%로 높아집니다.</p></div>
      </div>
      ${table('우대금리 적용 범위별 연간 세전 손익 · 억 원',['우대폭','전환액 1조 원만 우대','수시물 전체 12.75조 원 우대'],[0,2,5,7,10].map(bp=>[bp+'bp',signed(65-bp),signed(65-12.75*bp)]))}
      <p>5bp를 전체에 적용하면 연 63.75억 원이 들어 1.25억 원만 남습니다. 손익분기 우대폭은 신규만 적용하면 65bp, 전체에 적용하면 약 5.10bp입니다. 실제 우대 대상 평잔을 확인해야 합니다.</p>
      <p><b>대체율도 확인합니다.</b> 수신이 줄어든 만큼 순마진 100bp인 자산을 줄이고 우대·기타 비용이 없다면 손익분기 대체율은 100 ÷ (100 + 65) ≈ 60.6%입니다. 60%만 유입되면 39억 원을 절감하지만 기여이익 40억 원이 사라집니다.</p>
    </details>
    <details><summary>당일 지급 · 10번째로 큰 감소일에 원화 10%는 94억 원 여유, 7%는 3,431억 원 부족</summary>
      <p>2026년 1분기부터 4분기 잠정치까지 수시물 비중은 56%에서 46%로 낮아졌고, 1년물 일평균 신규액은 133억 원에서 626억 원으로 늘었습니다. 아래 비교는 12월 10일 비중 47%를 적용한 수시물 11.75조 원 기준입니다.</p>
      ${table('2026년 감소일 112일 · 지급 후 원화 잔액, 음수는 부족액(억 원)',['구분','일말 순감소액','원화 10%','원화 7%'],outflows.map(([label,n])=>[label,n.toLocaleString('ko-KR'),signed(totalEok-n),signed(krwEok-n)]))}
      <p>다른 입금 없이 전체 순감소액을 한 번에 지급하는 가정입니다. 기간물 상환이 섞여 있고 장중 입출금 순서를 알 수 없습니다. 정규분포 99% 가정치 8,703억 원을 실제로 최소 15일이 초과했습니다. 이를 지급 한도로 쓰기 어렵습니다.</p>
      <p><b>장중 원화 하한</b> · 확정 지급액은 별도 적립합니다. 나머지 지급액에서 실제 입금된 원화를 차감한 누적 순지급의 최댓값에 안전여유를 더해 수시물의 10%와 비교하고 큰 금액을 확보합니다. 시각이 불분명하면 지급부터 반영합니다.</p>
      <p><b>외화국채 인정 한도</b> · 검증 후에도 수시물의 3%, 담보·할인·환전비 차감 후 보충 가능액, 원화 10%에서 장중 필요액과 안전여유를 뺀 잔액 중 최솟값까지만 인정합니다. 잔액이 음수이면 인정액은 0입니다.</p>
      <p>원화 ${fxEok.toLocaleString('ko-KR')}억 원을 연 4%p 높은 수익률로 1년간 운용하면 추가 비용 전 최대 <b>연 ${Math.round(fxEok*.04)}억 원</b>입니다. 금리 보고서의 연 180억 원은 수시물 비중 60% 기준입니다. 수시물 전환 시에는 잔액이 바뀌므로 연 65억 원과 단순 합산할 수 없습니다.</p>
      <small>자료 · 당사 분기별 수신 집계와 일간 변동 요약표, 2026.12.17 ALM 검토안 부록 A·B</small>
    </details>
    <details><summary>글로벌 금융그룹 7곳 · 장중 지급과 장기 조달 관리 사례</summary>
      <p>골드만삭스처럼 장중 지급 여력을 따로 점검하고 모건스탠리처럼 운용기간에 맞춘 조달비용을 부서별 손익에 반영하는 방안입니다.</p>
      ${table('2026년 3분기 그룹 공시 · 그룹명을 누르면 원문으로 이동',['공시','평균 LCR','관리 방식과 관측 사례'],groups)}
      <p>HSBC는 9월 말까지 12개월 평균, 나머지는 3분기 평균입니다. 일부 절차는 2025년 연차보고서 기준입니다. LCR은 30일 스트레스 순유출액 대비 고유동성자산 비율이므로 수시물 현금 보유율과 직접 비교할 수 없습니다.</p>
    </details>
    <details><summary>연구 근거와 만기 단축 중단 기준</summary>
      <p><a href="https://consensus.app/papers/brunnermeier-oehmke-the-maturity-rat-race/w:6609c674-d798-46c8-948a-d5ee5c6ea899/" target="_blank" rel="noopener noreferrer">Brunnermeier·Oehmke(2013)</a>는 채권자가 단기를 선호하면 전체 조달 만기가 지나치게 짧아질 수 있음을 보였습니다. <a href="https://consensus.app/papers/drechsler-savov-banking-on-deposits-maturity-transformation/w:892c7142-0412-427a-af33-6f4091537c19/" target="_blank" rel="noopener noreferrer">Drechsler 외(2021)</a>의 예금 연구를 적용하려면 시장금리 변화가 실제 수신금리에 얼마나 빨리 반영되는지 측정해야 합니다.</p>
      <p><a href="https://consensus.app/papers/cipriani-eisenbach-tracing-bank-runs-in-real-time/w:ab220fa7-0c74-45e0-9950-554418a0ba2d/" target="_blank" rel="noopener noreferrer">Cipriani 외(2024)</a>의 대형 고객 인출 사례, <a href="https://consensus.app/papers/copestake-kirti-banks’-joint-exposure-to-market-and-run-risk/w:a2ad50aa-b87e-475f-8496-85328d22a564/" target="_blank" rel="noopener noreferrer">Copestake 외(2023)</a>의 자금 이탈과 자본 손실, <a href="https://consensus.app/papers/jukonis-letizia-the-impact-of-derivatives-collateralization-on/w:2c7d743b-de66-400c-8b65-90e9b415a44d/" target="_blank" rel="noopener noreferrer">Jukonis 외(2024)</a>의 증거금 연구를 참고해 인출과 추가 담보 요구가 겹치는 상황을 점검합니다. 이 논문들만으로 원화 10%의 적정성을 확정할 수 없습니다.</p>
      <p><b>만기 단축을 멈추는 조건</b> · 추가 이자 절감액이 현금 보유·우대·차환·비상조달·헤지 비용과 수신 감소에 따른 기여이익 손실을 감당하지 못하면 중단합니다. 이익이 남더라도 장중 지급이 어렵거나 1개월·3개월 유동성 기준과 내부 여유를 지키기 어려우면 만기를 늘립니다.</p>
    </details>
  </div>`;
}


function overview() {
  return `<header class="cb-overview">
    <div class="cb-mast">
      <span>한국투자증권 · 발행어음 수시물 유동성 검토</span>
      <div class="cb-report-title">
        <h1>현금성자산 비중에 대한 이론적·케이스 분석</h1>
        ${cashBufferStatus}
      </div>
      ${riskByline('cash-buffer-analysis')}
      <p>현재 검토 중인 안건으로, 원화 보유 비율과 외화국채 인정 범위는 아직 확정되지 않았습니다.</p>
      <p>수시물의 ${RATE_RESPONSE_DEFAULTS.bufferTotalPct}%를 확보해도 고객이 인출하는 시각에 원화가 부족할 수 있습니다.</p>
    </div>
    <aside class="cb-insight cb-alm" aria-labelledby="cb-alm-title">
      <div class="cb-kicker">2026.12.17 · 자산부채관리(ALM) 검토안</div>
      <h2 id="cb-alm-title">원화는 수시물의 10%로 잠정 유지하고, 1년물 일부는 60~90일물로 분산 검토</h2>
      <p>수시물과 90일물의 고시금리가 같다면 수시물로만 조달해도 금리 이점은 없습니다. 확정된 만기 상환액은 별도로 확보합니다. 90일물은 상환일을 미리 알 수 있어 지급 일정을 분산하기 쉽습니다.</p>
      <p><b>외화국채 인정은 보류합니다.</b> 원화 완충비율 10% 중 최대 3%p를 외화국채로 대체할지는 고객 인출 시각까지 원화가 실제로 입금되는지 검증한 뒤 결정합니다.</p>
      <small>근거 · 12월 17일 ALM 연구 요약(Consensus 논문 및 글로벌 금융그룹 7곳의 사례 검토). 확정 정책이나 검증된 최적값은 아닙니다.</small>
    </aside>
    ${almReview()}
    <figure class="cb-flow">
      <svg viewBox="0 0 960 235" role="img" aria-labelledby="cb-flow-title cb-flow-desc">
        <title id="cb-flow-title">부채의 이탈 속도와 자산의 현금화 시점 비교</title>
        <desc id="cb-flow-desc">확정 일정과 고객군별 비예측 인출을 분리해 시각별 필요액을 계산합니다. 당일 입금 원화로 우선 지급하고, 다음 영업일 이후 외화자산으로 보충합니다.</desc>
        <defs><marker id="cb-tip" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5 0 7" fill="#6987a1"/></marker></defs>
        <g class="cb-svg-title">
          <text x="12" y="26">① 부채 · 누가 언제 인출하나</text>
          <text x="647" y="26">② 자산 · 언제 원화가 들어오나</text>
        </g>
        <g fill="none" stroke="#6987a1" stroke-width="2" marker-end="url(#cb-tip)">
          <path d="M314 84 H337 Q347 84 347 94 V129 H373"/>
          <path d="M314 181 H337 Q347 181 347 171 V129 H373"/>
          <path d="M580 129 H610 V94 Q610 84 620 84 H644"/>
          <path d="M580 129 H610 V171 Q610 181 620 181 H644"/>
        </g>
        ${flow.map(([title,desc,tag],i)=>`<g transform="translate(${i<2?12:647} ${i%2?141:44})">
          <rect width="301" height="80" rx="9" fill="${['#eef5fd','#eef5fd','#e5f5ef','#fbf3e6'][i]}"/>
          <text x="15" y="31" class="cb-svg-title" fill="${['#105692','#105692','#096659','#894506'][i]}">${title}</text>
          <text x="287" y="30" text-anchor="end" font-size="15" fill="#415972">${tag}</text>
          <text x="15" y="61" font-size="17">${desc}</text></g>`).join('')}
        <rect x="377" y="73" width="204" height="112" rx="12" fill="#133b5c"/>
        <g text-anchor="middle" font-size="20" font-weight="700">
          <text x="479" y="115" fill="#cee7fd">지급 시각별</text>
          <text x="479" y="148" fill="white">원화 부족액 산출</text>
        </g>
      </svg>
      <div class="cb-flow-small">${flow.map(([title,desc,tag],i)=>`
        ${i===0?'<h3>① 부채 · 누가 언제 인출하나</h3>':''}
        ${i===2?'<strong>지급 시각별 원화 부족액 산출</strong><h3>② 자산 · 언제 원화가 들어오나</h3>':''}
        <div><b>${title}</b> · ${tag}<br>${desc}</div>`).join('')}</div>
      <figcaption>같은 날에도 고객 지급이 원화 입금보다 빠르면 필요한 원화를 미리 확보해야 합니다.</figcaption>
    </figure>
  </header>`;
}

function table(caption, headers, rows, cls='') {
  return `<div class="cb-scroll" role="region" aria-label="${caption}" tabindex="0">
    <table class="cb-table ${cls}"><caption>${caption}</caption>
      <thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([head,...cells])=>`<tr><th scope="row">${head}</th>${cells.map((c,i)=>`<td data-label="${headers[i+1]}">${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
}

function bars(pairs) {
  return pairs.map(([label,value,display])=>`<div class="cb-bar"><span>${label}</span><b>${display??value+'%'}</b>
    <i aria-hidden="true"><i style="width:${value}%"></i></i></div>`).join('');
}

const ruleLink = (number,label=number) => `<a data-reg-jump href="?q=${number}#regulations">${label}</a>`;
const rateLink = (view,label) => `<a data-loan-jump href="?view=${view}#rate-response">${label}</a>`;

function regulationComparison() {
  const rows = [
    ['종투사 단기금융업무'+ruleLink('제4-102조의8','제4-102조의8⑥'),
      '각각 1개월·3개월 안에 상환할 조달자금',
      bars([['1개월',100,'≥100%'],['3개월',100,'≥100%']]),
      '같은 기간 안에 만기가 오는 운용자산을 합산합니다. 두 기간을 각각 충족해야 합니다.'],
    ['당사 수시물<small>내부 관리기준</small>','발행어음 수시물 잔액',
      bars([['당일 원화',RATE_RESPONSE_DEFAULTS.bufferTotalPct]]),
      '고객이 당일 인출할 때 즉시 지급할 원화 현금·예치금 등을 확보합니다.'],
    ['은행 지급준비금<small>한국은행법 제55·56·58조</small>','월평균 지급준비 대상 채무를 예금 종류별로 구분',
      bars([['기타예금',7],['정기 등',2],['일부 저축',0]]),
      '한국은행 당좌예금과 시재 한국은행권(필요지준의 35% 한도)을 인정합니다. 세부 비율은 금융기관 지급준비규정 제2조에 따릅니다.'],
    ['증권사 기관 간 RP 매도'+ruleLink('제5-23조의2'),
      '장외 RP의 약정 만기별로 직전 3개월의 월별 일평균 매도잔액 중 최고액',
      bars([['익일',20],['2~3일',10],['4~6일',5],['7일 이상',0]]),
      '처분 제한이 없는 현금·예적금·CD·증금 예탁금과 당일 인출 가능한 대출약정(커미티드라인) 등입니다. 영업일 기준이며 환매일 미정은 10%입니다.'],
    ['국내 원화 MMF'+ruleLink('제7-16조','제7-16조③~⑤'),'해당 원화 MMF의 집합투자재산',
      bars([['1영업일',10],['7영업일',30]]),
      '현금·국채·통안증권·RP 매수 등과 기한 내 만기 CD 등을 인정합니다. 각 비율 미달 시 해당 적격군 밖의 자산 취득을 제한합니다.'],
    ['미국 MMF<small>SEC Rule 2a-7</small>','펀드 총자산 기준으로 신규 취득 직후 판정',
      bars([['일간 DLA',25],['주간 WLA',50]]),
      '현금·미국 정부 직접채무와 만기·현금화 요건을 충족하는 자산 등입니다. 일간은 1영업일, 주간은 5영업일 기준입니다. 면세 MMF는 일간 요건에서 제외합니다.']
  ];
  return section(0,'수시물 10%와 만기별 유동성비율 100%는 무엇을 측정하나',`
    <p>종투사 규정은 만기가 맞는 자산이 충분한지, 당사 내부 기준은 오늘 지급할 원화가 충분한지 봅니다.</p>
    ${table('유동성 기준별 분모와 인정자산 · 막대는 각 분모의 0~100%', ['적용 대상','산정 분모','비율과 기한','인정자산과 적용 조건'],rows,'cb-rules')}
    <p class="cb-note">은행의 기타예금에는 요구불·수시입출식예금 등이 포함됩니다. 정기예적금·부금·대상 CD는 2%, 재형저축·장기주택마련저축 등은 0%입니다. 지준 대상 금융기관에 발행한 CD는 제외합니다.</p>
  `);
}

const eras = [
  ['1863~1933','고정 현금지준','예금보험 도입'],
  ['1984~','도매자금 이탈','지준 부담 축소'],
  ['2008~','고유동성자산','고객별 유출률'],
  ['2020~2024','디지털 집중 인출','결제 시차 관리']
];

function runHistory() {
  const events = [
    ['1863~1907<br>뉴욕 신탁회사','1863~64년 국법은행제 도입 이후 뉴욕 국법은행의 현금지준은 25%였습니다. 대도시 신탁회사는 1906년 뉴욕주법상 총 15% 중 3분의 1인 5%를 현금으로 보유했습니다.','1907년 Knickerbocker Trust 등 청산소 비회원 신탁회사에서 인출이 집중됐습니다. 비상시에는 현금 보유액과 긴급 자금 접근성이 함께 중요합니다.'],
    ['1913.12.23<br>연방준비법','제정 당시 제19조의 요구불 지준율은 중앙준비도시 18%, 준비도시 15%, 지방은행 12%였습니다. 정기예금은 5%였습니다.','1917년 6월 개정으로 요구불은 같은 순서로 13% / 10% / 7%, 정기는 3%로 낮아졌습니다.'],
    ['1929~33<br>대공황','은행 도산과 인출 사태가 이어졌습니다. 1933년 미국은 연방예금보험공사(FDIC)를 설립했고, 1934년 1월부터 예금 보호를 시작했습니다.','위기에 지준을 쓰는 순간 최저 기준을 어기면 보유 현금의 활용이 제한됩니다. 인출 조건과 복원 절차를 함께 정해야 합니다.'],
    ['1984.05<br>Continental Illinois','대규모 무보험 자금이 전산 이체로 빠져나갔습니다. 5월 8~17일 민간 조달이 약 100억 달러 줄었고, 7월 26일까지 약 70억 달러가 더 빠져나갔습니다.','도매 조달의 집중도와 당일 이체 속도가 손실 대응 시간을 좌우했습니다.'],
    ['2008.03<br>베어스턴스','SEC의 3월 20일 기록상 지주사 유동성 풀은 3월 10일 181억 달러에서 13일 20억 달러로 사흘 만에 줄었습니다. <b>$18.1B → $2.0B</b>','사흘 사이 담보조달과 차환 여건이 달라졌습니다. 위기에도 쓸 수 있는 한도를 따로 확인해야 합니다.'],
    ['2008.09~2013<br>프라임 MMF·은행','리먼 파산 직후 Reserve Primary Fund의 주당 순자산가치가 0.97달러로 하락했습니다. 기관형을 중심으로 환매가 확산돼 9월 15일 주간 미국 과세형 프라임 MMF 전체에서 약 3,000억 달러가 빠져나갔습니다(SEC 후속 연구 기준 $300B+).','미국은 2010년 MMF 일간 10%·주간 30% 기준을 도입했습니다. 바젤 III는 2013년 은행에 고유동성자산(HQLA)과 차등 유출률을 적용하는 유동성커버리지비율(LCR) 기준을 발표했습니다.'],
    ['2020.03<br>현금 확보 수요 급증','코로나19 충격으로 현금 수요가 몰렸습니다(Dash-for-Cash). 3월 11~24일 미국 공모 기관형 프라임 MMF의 환매 규모는 약 1,000억 달러였습니다.','동시에 매도 주문이 몰리면 우량 자산도 예상 시각에 현금화하기 어려워집니다.'],
    ['2022.09<br>영국 LDI','영국 국채금리 급등으로 부채연계투자(LDI) 펀드에 추가 담보 요구가 발생했습니다. 연기금의 현금 납입이 늦어지면서 국채 매도 압력이 커졌습니다.','증거금 납부 시각과 담보 조달·결제 시각을 맞춰야 합니다.'],
    ['2023.03<br>SVB','2022년 말 SVB금융그룹 예금의 약 94%가 비보호 예금이었습니다. 3월 9일 <b>420억 달러($42B)</b>가 유출됐고, 10일에는 <b>1,000억 달러($100B)</b>의 추가 인출 요청이 대기 중이었습니다.','은행 예금 1,660억 달러 기준으로 유출 약 25%와 대기 약 60%를 합치면 약 85%입니다. 집중된 전자 인출에 비해 보유 증권의 담보 이전과 현금화가 지연됐습니다.'],
    ['2023.07~2024.04<br>미국 MMF 개혁','SEC는 2023년 7월 개혁안을 의결하고 10월 2일 주간 유동자산 비율과 연계한 환매중단(Gate) 권한을 폐지했습니다.','2024.04.02부터 유동자산 기준을 일간 <b>10% → 25%</b>, 주간 <b>30% → 50%</b>로 상향했습니다.']
  ];
  return section(1,'뱅크런이 바꾼 네 가지 유동성 관리 방식',`
    <figure class="cb-timeline">
      <svg viewBox="0 0 960 138" role="img" aria-label="${eras.map(e=>e.join(' ')).join(', ')}">
        <path d="M120 49 H840" stroke="#a7bed1" stroke-width="3"/>
        ${eras.map(([year,a,b],i)=>`<g transform="translate(${120+i*240},0)" text-anchor="middle">
          <text y="21" font-size="17" font-weight="650">${year}</text>
          <circle cy="49" r="15" fill="${i>1?'#007767':'#125993'}"/>
          <text y="55" font-size="16" fill="white" font-weight="700">${i+1}</text>
          <text y="94" font-size="20" font-weight="700">${a}</text>
          <text y="120" font-size="17" fill="#425971">${b}</text></g>`).join('')}
      </svg>
      <ol>${eras.map(([date,issue,policy])=>`<li><b>${date}</b> ${issue} · ${policy}</li>`).join('')}</ol>
      <figcaption>1863~2024년 주요 사건을 관리 방식에 따라 네 세대로 구분했습니다. 제도별 적용 시기는 서로 겹칩니다.</figcaption>
    </figure>
    <div class="cb-findings">
      <div><b>지급 수단</b>적격 국채의 담보가치 확인</div>
      <div><b>결제 시계</b>당일 원화와 후속 입금 분리</div>
      <div><b>고객 구성</b>법인·고액 인출 집중도 점검</div>
      <div><b>실행 검증</b>정기 현금화 훈련(Fire-drill)</div>
    </div>
    ${table('사건별 자금 이탈과 대응',['시기·사건','당시 상황과 변화','유동성 관리에 미친 영향'],events,'cb-history')}
    <aside class="cb-insight"><h3>‘역 앞의 마지막 택시’ 역설</h3>
      <p>역 앞에 택시 한 대가 항상 대기해야 한다면 마지막 한 대는 승객을 태울 수 없습니다. Charles Goodhart는 이 비유로 고정 지준 하한이 위기 때 현금 사용을 가로막는 문제를 설명했습니다.</p>
      <small>Charles Goodhart (2008), <i>Liquidity risk management</i>, Banque de France, Financial Stability Review 11, p. 41.</small>
    </aside>
    <h3>중앙은행별 예금 지급준비율</h3>
    <div class="cb-reserves">
      <div><strong>0% 또는 미부과</strong><b>미국 · 영국 · 캐나다 · 호주 · 뉴질랜드 · 스웨덴</b>
        <p>미국은 2020.03.26부터 0%입니다. 캐나다는 1992년 6월부터 1994년 6월까지 단계적으로 폐지했습니다.</p></div>
      <div><strong>1%</strong><b>유로존 ECB</b><p>만기 2년 이하 예금 등 대상 부채에 적용합니다.</p></div>
      <div><strong>7% · 2% · 0%</strong><b>한국은행</b><p>기타예금, 정기예적금 등, 일부 저축 순입니다.</p></div>
    </div>
    <p class="cb-note">예금에 비례하는 통화정책 지준을 비교했습니다. 호주의 시간 외 결제자금 요건과 스웨덴의 중앙은행 재원 보강용 무이자 예치는 별도입니다. 지준 부담이 줄어도 은행의 유동성 관리 의무는 남습니다.</p>
  `);
}

const ladder = [
  ['T+0','지급 시각별 원화','개장 전·장중·마감 후 인출을 나눕니다. 국내 RP도 실제 원화 입금 이후에만 지급재원에 넣습니다.'],
  ['T+1~2','후속 보충','외화국채 매각·RP·환전의 결제일을 맞춥니다. 양국 휴일과 환헤지 증거금을 반영합니다.'],
  ['T+3~30','차환과 회수','차환 실패 시 만기도래 자산으로 지급할 수 있는지 확인합니다. 1·3개월 법정 비율도 별도로 점검합니다.']
];

function frameworks(firm) {
  const runoff = [
    ['안정 소매예금',5,'3~5%'],['덜 안정적인 소매예금',10,'≥10%'],
    ['비금융법인 등 · 적격 운영예금',25],['비금융법인 · 비운영 무담보',40],
    ['금융기관 · 비운영 무담보',100]
  ];
  return section(2,'오늘 필요한 원화와 평시 운용 규모를 어떻게 정할까',`
    <article class="cb-model">
      <h3>① 먼저 인출할 유인은 언제 커지나</h3>
      <div class="cb-chain">
        <span>비보호 자금의 동시 인출 우려</span><span>먼저 찾으면 유리하다는 판단</span><span>단시간에 지급 수요 집중</span>
      </div>
      <p>Diamond-Dybvig(1983)는 다른 고객도 인출하리라는 예상만으로 뱅크런이 생길 수 있음을 보였습니다. Goldstein-Pauzner(2005)는 자산 건전성과 고객이 접한 정보에 따라 인출 임계점이 달라짐을 설명합니다.</p>
      <p class="cb-note">선점 유인(First-Mover Advantage)을 점검하려면 상위 고객들이 동시에 인출해도 약속한 시간 안에 지급할 수 있는지 확인해야 합니다.</p>
    </article>
    <article class="cb-model">
      <h3>② Miller-Orr(1966) · 평시 현금 보충 규모</h3>
      <div class="cb-formula">
        <div><small>목표 현금 Z와 하한 L의 차이</small>
          <strong aria-label="Z 빼기 L은 3 b 시그마 제곱 나누기 4 i의 세제곱근">Z − L = (3bσ² / 4i)<sup>1/3</sup></strong></div>
        <dl>
          <dt>σ²</dt><dd>확정 일정을 뺀 일별 비예측 순유출의 분산</dd>
          <dt>b</dt><dd>자산을 현금으로 바꿀 때 드는 건당 고정비용</dd>
          <dt>i</dt><dd>하루 현금 보유로 포기하는 수익률</dd>
        </dl>
      </div>
      <p>유출 변동성이나 전환비용이 크면 한 번에 더 많이 보충하고, 현금의 기회비용이 크면 보충 규모를 줄입니다. 모형은 하한 L을 외부에서 정합니다. 극단적인 동시 인출은 실제 상위 감소일과 별도 스트레스 분석으로 하한에 반영합니다.</p>
    </article>
    <article class="cb-model">
      <h3>③ 바젤 III · 고객별 유출률과 통화별 지급 가능성</h3>
      <div class="cb-columns">
        <figure class="cb-runoff"><figcaption>은행 LCR의 30일 스트레스 유출률</figcaption>${bars(runoff)}</figure>
        <div class="cb-explain">
          <b>LCR = 고유동성자산 ÷ 30일 순현금유출액</b>
          <p>바젤 기준은 평시 100% 이상입니다. 위기에는 유동성 확보를 위해 자산을 사용하면서 일시적으로 100%를 밑돌 수 있습니다. 적격 국채 등 Level 1은 바젤 기본 할인율이 0%이며 감독당국이 별도 할인을 적용할 수 있습니다.</p>
          <p>안정 소매는 통상 5%이고 예금보험 등 요건 충족 시 3%입니다. 결제·수탁 등 적격 운영예금은 25%, 전액 보호된 비금융법인 비운영 예금은 20%가 적용될 수 있습니다.</p>
        </div>
      </div>
      <p class="cb-note">은행의 예금별 스트레스 가정입니다. 당사 수시물의 내부 하한을 정할 때는 해당 고객군의 실제 유출률이 필요합니다.</p>
      <div class="cb-fx">
        <h4>통화가 다르면 어떤 기준을 적용하나</h4>
        <p><b>일반 원칙</b> · BCBS 238 문단 17·42·44·209~212. 단일 표시통화로 환산한 합산 LCR(평시 100% 이상)과 함께 총부채의 5% 이상인 통화별 유출과 자산 구성을 모니터링합니다. 환전 가능성과 통화 집중도, 이체 제한을 점검합니다. 통화별 최저치에는 국제 공통 기준이 없습니다.</p>
        <p><b>자국통화 HQLA 부족국 특례</b> · ALA Option 2(문단 55~64, 각주 29)는 감독당국의 허용이 필요합니다. 한국은 국고채·통안채 등 원화 유동성 수단을 운용하며 BIS의 한국 이행평가에서 이 특례는 미적용입니다.</p>
        <div class="cb-ala"><div><b>최대 25%</b>통상적인 통화 불일치에 대해 추가 할인을 면제할 수 있는 범위입니다. 분모는 국내통화 순현금유출액입니다.</div>
          <div><b>초과분 최소 8%</b>USD·EUR·JPY 등 주요 통화 HQLA 중 면제선을 넘는 금액에 적용하는 환율 할인</div></div>
        <p>외화자산의 인정 상한은 감독당국이 별도로 정합니다. BCBS 248 문단 19·36·47~48은 위기 때도 통화 간 자금을 당일 이전할 수 있는지 점검하도록 합니다. 이 검토안에서는 결제에 하루 이상 걸리는 자산을 당일 재원에서 제외합니다.</p>
      </div>
    </article>
    <article class="cb-model">
      <h3>④ 미국 MMF의 25%·50% 기준과 발행어음의 세 가지 차이</h3>
      ${table('SEC Rule 2a-7과 발행어음의 구조 비교',['점검항목','미국 MMF','당사 발행어음'],[
        ['지급 주체','펀드 재산으로 환매에 대응합니다. 운용사 지원을 전제하지 않습니다.',
          `발행사 고유계정의 채무입니다. ${firm?`2026년 3분기 별도 자기자본은 ${firm.equityTril.toFixed(2)}조 원입니다.`:''} 증권금융·은행 RP 차입은 담보와 가용 한도를 확인해야 하며 자기자본 자체를 당일 현금에 더하지 않습니다.`],
        ['통화와 시차','달러 현금과 미국 정부의 직접채무 등을 유동자산으로 인정합니다.','국내 국채의 당일 RP와 외화국채의 매각·환전(T+1~2 가정)을 구분합니다. 추가 증거금도 차감합니다.'],
        ['병행 규제','일간·주간 유동자산 비율을 총자산 기준으로 확인합니다.','수시물 내부 기준과 별도로 1개월·3개월 유동성비율을 각각 100% 이상 유지합니다.']
      ],'cb-structure')}
    </article>
    <article class="cb-model">
      <h3>⑤ 시간대별 생존사다리 · 처음 부족해지는 시점 확인</h3>
      <div class="cb-ladder">${ladder.map(([time,title,body])=>`<div><strong>${time}</strong><b>${title}</b><p>${body}</p></div>`).join('')}</div>
      <p>각 시점의 가용액은 기초 현금에 그때까지 들어온 자금을 더하고 누적 지급액과 증거금을 뺀 금액입니다. 보유비용 절감은 매일 쌓이지만 급매 손실과 결제 지연은 한 번에 발생할 수 있습니다. 지급 여력이 처음 음수가 되는 시각부터 확인합니다.</p>
    </article>
  `);
}

function quarterChart(rows) {
  if(!rows?.length) return '<p>해당 기간의 분기별 수시물 비중을 확인할 수 없습니다.</p>';
  const first=rows[0], last=rows.at(-1);
  const groups=new Map();
  for(const row of rows) {
    const year=row.quarter.slice(0,4);
    if(!groups.has(year)) groups.set(year,[]);
    groups.get(year).push(row);
  }
  return `<figure class="cb-trend">
    <figcaption><b>분기별 수시물 비중</b><span>${first.quarter} ${first.demandSharePct}% → ${last.quarter} ${last.demandSharePct}%${last.provisional?' 잠정':''}</span></figcaption>
    <div>${Array.from(groups,([year,group])=>`<div class="cb-year"><b>${year}년</b><div>
      ${group.map(q=>`<div class="cb-quarter${q.provisional?' provisional':''}">
        <div><i style="height:${q.demandSharePct}%"><b>${q.demandSharePct}%</b></i></div>
        <span>${q.quarter.slice(-1)}분기${q.provisional?' 잠정':''}</span>
      </div>`).join('')}</div></div>`).join('')}</div>
  </figure>`;
}

function observations(D) {
  const {absolute, decreases}=dailyFunding;
  const {noteTril,demandPct,fxBondEok,fxDepositEok}=decemberFunding;
  const {totalEok,demandTril,krwEok,fxEok}=currentBuffer();
  const {bufferTotalPct,fxCapPct}=RATE_RESPONSE_DEFAULTS;
  const values=[['평균',decreases.mean],['10번째',decreases.tenth],['3번째',decreases.third],['최대',decreases.largest]];
  return section(3,'하루 최대 감소액 중 얼마가 예상 밖 수시물 인출이었나',`
    <p>2026년 발행어음 전체의 일간 변동 ${absolute.count}건 중 수신 감소일은 ${decreases.count}일입니다. 기간물 만기와 신규 유입이 섞인 순변동이어서 이 집계만으로 수시물의 당일 인출률을 확정하기 어렵습니다.</p>
    ${quarterChart(D.rateResponseEvidence?.kisQuarterlyFunding)}
    <div class="cb-positions">
      <div><span>11월 말·12월 10일 수시물 비중</span><b>각각 ${demandPct}%</b></div>
      <div><span>12월 10일 외화국채</span><b>${fundingAmount(fxBondEok)}</b></div>
      <div><span>같은 날 외화예금</span><b>${fundingAmount(fxDepositEok)}</b></div>
    </div>
    <p class="cb-note">분기 집계와 특정일 잔액의 비중은 시점이 다릅니다. 외화국채와 외화예금은 원화 입금 전까지 T+0 재원에서 제외합니다.</p>
    <div class="cb-columns">
      <figure class="cb-decline">
        <figcaption>발행어음 전체 · 감소일 ${decreases.count}일 기준</figcaption>
        ${bars(values.map(([label,v])=>[label,100*v/decreases.largest,'−'+fundingAmount(-v)]))}
        <small>막대 길이는 최대 감소액 대비 절댓값입니다.</small>
      </figure>
      <div class="cb-example"><h3>동일 잔액으로 본 당일 지급 여력</h3>
        <p>${noteTril}조 원 가정 × ${demandPct}% = 수시물 ${demandTril.toFixed(2)}조 원</p>
        <div class="cb-stacked"><b>원화 ${bufferTotalPct}%</b><strong>${fundingAmount(totalEok)}</strong><i></i></div>
        <div class="cb-stacked"><b>원화 ${bufferTotalPct-fxCapPct}%</b><strong>${fundingAmount(krwEok)}</strong><i style="width:${100*krwEok/totalEok}%"></i></div>
        <p>나머지 ${fxCapPct}%p인 <b>${fundingAmount(fxEok)}</b>을 외화국채로 채우면 그만큼 당일 지급할 원화가 줄어듭니다.</p>
        <small>금리 보고서 STEP 07과 같은 예시입니다. 실제 부족액은 일중 입출금 원장으로 확인합니다.</small>
      </div>
    </div>
    <h3>두 가지 실증 점검 과제</h3>
    <div class="cb-check-pair">
      <div><b>① 예정된 지급과 비예측 유출 분리</b><p>상위 감소일의 기간물 상환, IPO 청약, 분기 말 결산 지급액 중 미리 확정된 금액을 대조합니다. 수시물 거래만 추려 시각별 누적 순유출의 최댓값과 분산을 다시 계산합니다.</p></div>
      <div><b>② 고객별 동시 인출 가능성 확인</b><p>개인 소액 CMA와 법인·고액 수시물을 나눕니다. 동일 차주의 복수 계좌를 합산하고 상위 고객 잔액 비중과 전일 잔액 대비 일간 이탈률을 비교합니다.</p></div>
    </div>
    <nav class="cb-jumps" aria-label="금리 환경 대응 보고서 관련 근거">
      ${rateLink('quarterly-funding','STEP 06 분기별 수신')}${rateLink('cash-buffer','STEP 07 완충자산')}${rateLink('daily-outflow','STEP 08 일간 변동')}
    </nav>
  `);
}

// Keep the case cards and the comparison matrix on the same assumptions.
const cases = [
  {
    key:'A', name:'원화 10% 유지', title:'현행 원화 10% 유지와 조달 만기 조정',
    design:'수시물의 10%를 당일 원화로 보유합니다. 1년물 신규 모집과 차환 속도를 조절하고 수시물로 대체되는 금액만큼 만기 금리차를 절감합니다.',
    liquidity:'수시물 10% 전액을 즉시 지급 가능', exposure:'추가 환전·증거금 부담 없음',
    income:'만기 금리차만 절감, 현금 기회비용 지속', evidence:'만기별 차환율·수시물 대체율',
    control:'1년물 모집을 줄여도 같은 금액이 수시물로 유입된다는 보장은 없습니다. 총수신 감소와 추가 현금 보유비용을 함께 확인합니다.'
  },
  {
    key:'B', name:'국내 국채 RP', title:'원화 10% 안에서 당일 RP 적격 국고채·통안채 인정',
    design:'원화 완충자산 총량 10%를 유지하고, 국내 단기 국고채·통안채 중 당일 환매조건부매매(T+0 Repo)로 원화 조달이 가능한 물량을 일부 인정합니다.',
    liquidity:'현금은 즉시, RP는 입금 후 지급 가능', exposure:'환위험 없음, 담보 할인·추가 납부 가능',
    income:'채권 이자에서 RP 조달비용 등 차감', evidence:'담보 사전 등록·한도·오후 결제 마감',
    control:'실제 담보 인정가와 대금 입금 시각으로 가용액을 산정합니다. 결제 마감 후 인출은 별도 원화 현금으로 대응하고 담보와 차입금을 중복 계상하지 않습니다.'
  },
  {
    key:'C', name:'고객군별 차등', title:'고객별 이탈률에 맞춘 차등 완충비율',
    design:'바젤의 고객 구분 방식을 참고해 분산된 개인 CMA 6~8%, 법인·고액 수시물 12~15%를 예시로 비교합니다. 고객 집중도가 높으면 15%를 넘는 기준도 검토합니다.',
    liquidity:'법인·고액군 원화 여력 확대', exposure:'원화로 적립하면 추가 환위험 없음',
    income:'고객 구성에 따라 수익 증가 또는 감소', evidence:'계좌 통합·고객군별 집중도와 동시 인출률',
    control:'소액 계좌가 많아도 같은 일정에 인출이 몰리면 하한을 높여야 합니다. 실측 분포로 구간을 검증한 뒤 고객별 잔액에 적용합니다. 분산된 소매 수신의 유인도 확인합니다.'
  },
  {
    key:'D', name:'일정별 사전 적립', title:'확정 지급은 T-2일부터 별도 적립',
    design:'기간물 만기와 공모주(IPO) 청약 등 지급액이 확정된 건은 지급 2영업일 전(T-2)에 별도 확보합니다. 상시 원화 하한은 나머지 비예측 수시물 순유출 분포로 정합니다.',
    liquidity:'예정일 적립 확대, 돌발 유출은 상시 하한 적용', exposure:'일정 변경과 중복 적립 위험',
    income:'평시 유휴 원화 감소분에서 사전 조달비 차감', evidence:'지급 사유·확정 시각·예측 오차',
    control:'예정일만 알려진 건은 확정액으로 차감하지 않습니다. 확정·취소 내역을 매일 대조하고 일정 변경과 당일 추가 청약은 별도 시나리오로 점검합니다.'
  },
  {
    key:'E', name:'원화와 외화국채', title:'당일 원화와 후속 외화국채를 분리한 2층 구조',
    design:'총 10% 중 당일 원화 하한 7~7.5%와 미국·일본 단기국채 2.5~3%p를 짝지어 비교합니다. 두 비중의 합을 10%로 맞추고 외화국채는 T+1~2 보충 재원으로만 봅니다.',
    liquidity:'원화 7~7.5% 즉시, 보충분은 T+0 제외', exposure:'환율·결제 지연·환헤지 증거금',
    income:'원화 재운용 수익에서 헤지·담보·환전비 차감', evidence:'미담보 국채·해외 RP·환전 입금 실적',
    control:'기보유 국채 중 담보로 제공하지 않은 물량을 선별합니다. 바젤 특례를 참고한 내부 검토 가정으로 환율 할인 8~10%를 적용하고 추가 증거금을 뺍니다. 분기마다 해외 Repo와 환전을 실행해 입금 시간을 확인합니다. 인정액이 모자라면 차액을 원화로 보충합니다.'
  },
  {
    key:'F', name:'경보별 원화 복원', title:'시장 스트레스에 따른 원화 비중 자동 복원',
    design:'CP−CD 스프레드, 외환스왑 시장의 조달 여건, 주간 순유출률을 함께 관찰합니다. 평시에만 보충자산 산입을 허용하고 경보가 발생하면 원화 하한을 10% 이상으로 자동 상향하는 안입니다.',
    liquidity:'경보 시 원화 10% 이상 복원 목표', exposure:'긴급 환전·담보 조달비용 상승 가능',
    income:'평시 운용이익에서 복원 비용 차감', evidence:'경보 선행시간·대체 한도·복원 소요시간',
    control:'기준 상향과 원화 입금에는 시차가 있습니다. 경보 발령부터 부족액 확보까지의 차입 경로, 실행 책임자와 정상화 기준을 먼저 정하고 과거 변동 구간에서 검증합니다.'
  }
];

function designCases() {
  const matrix=cases.map(c=>[c.key+' · '+c.name,c.liquidity,c.exposure,c.income,c.evidence]);
  return section(4,'같은 지급 수요에 대응하는 여섯 가지 설계',`
    <p>원화 10% 유지안을 기준으로 당일 지급 여력, 비용과 실행 조건을 비교합니다. B~F의 비중과 운영 방식은 검토안입니다.</p>
    <aside class="cb-insight">
      <h3>12월 17일 추가 검토 · 1년물 만기를 줄일 때의 판단 기준</h3>
      <p>1년물 일부를 60~90일물로 바꾸면 금리가 낮은 만큼 이자를 아낄 수 있지만 차환 횟수가 늘어납니다. 만기일을 나눠도 재조달 금리가 오르거나 고객이 만기 연장을 거절하면 절감액이 줄어듭니다.</p>
      <p><b>비용 비교</b> · 같은 원금과 기간으로 1년물 이자와 단기물의 최초·차환 이자를 비교합니다. 여기에 추가 현금 보유에 따른 기회비용과 비상조달 비용을 반영합니다.</p>
      <p><b>지급 여력</b> · 차환에 실패한 만기 상환과 수시물 인출이 겹치는 날에도 시간대별 원화 잔액이 부족하지 않은 범위에서 전환 규모를 정합니다.</p>
    </aside>
    <div class="cb-tabs" role="tablist" aria-label="완충자산 설계 대안">
      ${cases.map(({key,name},i)=>`<button type="button" id="cb-tab-${key}" role="tab" aria-controls="cb-choice-${key}" aria-selected="${!i}" tabindex="${i?-1:0}" data-cb-case="${key}"><span>${key}</span>${name}</button>`).join('')}
    </div>
    ${cases.map((c,i)=>`<article class="cb-choice" id="cb-choice-${c.key}" role="tabpanel" aria-labelledby="cb-tab-${c.key}" tabindex="0"${i?' hidden':''}>
      <h3><span>Case ${c.key}</span>${c.title}</h3><p>${c.design}</p>
      ${c.key==='F'?`<div class="cb-signals">
        <div><b>Green · 평시</b>적격 보충자산 산입</div>
        <div><b>Yellow · 주의</b>산입 중단 · 원화 10% 복원</div>
        <div><b>Red · 경계</b>10% 이상 · 추가 조달 실행</div>
      </div>`:''}
      ${c.key==='E'?`<div class="cb-pairs">${[[7,3],[7.5,2.5]].map(([kr,fx])=>`<div><span style="flex:${kr}">당일 원화 ${kr}%</span><span style="flex:${fx}">후속 ${fx}%p</span></div>`).join('')}</div>`:''}
      <div class="cb-condition"><b>운영 조건</b><p>${c.control}</p></div>
    </article>`).join('')}
    ${table('6개 대안 종합 비교 · 비용 차감 후 기대 효과',['설계 대안','T+0 원화 방어력','통화·증거금 및 운영 위험','기대 수익 개선 요인','선결 검증 데이터'],matrix,'cb-matrix')}
    <p class="cb-note">고객별 이탈률과 거래비용을 확인하기 전에는 수익 개선폭을 확정할 수 없습니다. D의 사전 적립이나 F의 복원 규칙은 다른 대안과 병행할 수 있습니다.</p>
  `);
}

const references = [
  ['국내 법령·업권별 유동성 기준',[
    ['한국은행 · 지급준비제도와 대상별 지준율','https://www.bok.or.kr/portal/main/contents.do?menuNo=200297'],
    ['한국은행법 제55·56·58조','https://law.go.kr/법령/한국은행법'],
    ['금융기관 지급준비규정 제2~4조','https://www.bok.or.kr/portal/law/fileDown.do?gb_code=01&lawseq=100423&seq=106872&fileNm=금융기관%20지급준비규정_20260827%20(2).pdf'],
    ['금융투자업규정 · 금융위원회고시 제2026-38호','https://law.go.kr/LSW/admRulLsInfoR.do?admRulSeq=2100000285020&admRulId=36022&joTpYn=Y&languageType=KO&chrClsCd=010201'],
    ['금융위원회 · RP 매도자 현금성자산 보유 의무','https://www.fsc.go.kr/no010101/74405']
  ]],
  ['바젤 III · 미국 MMF와 결제 시차',[
    ['BCBS 238 · 2013.01, LCR과 통화 구성 (§17·30·42·44·49~50)','https://www.bis.org/publications/201301-standards-basel-iii-liquidity-coverage-ratio-and-liquidity-risk-monitoring-tools.pdf'],
    ['BCBS 238 · ALA Option 2 (§55~64, 각주 29)','https://www.bis.org/publications/201301-standards-basel-iii-liquidity-coverage-ratio-and-liquidity-risk-monitoring-tools.pdf#page=23'],
    ['BCBS 238 · 유출률(§75~79·93·107~110)과 주요 통화(§209~212)','https://www.bis.org/publ/bcbs238.htm'],
    ['BCBS 248 · 2013.04, 일중 유동성 모니터링(§19·36·47~48)','https://www.bis.org/publications/201304-standards-monitoring-tools-intraday-liquidity-management.pdf#page=12'],
    ['BIS · 한국 LCR 이행평가, 부속서 14','https://www.bis.org/publications/201609-implementation-reports-rcap-assessment-basel-iii-lcr-regulations-korea.pdf#page=38'],
    ['미국 SEC · 2010년 MMF 규칙과 2008년 환매','https://www.sec.gov/files/rules/final/2010/ic-29132.pdf#page=6'],
    ['미국 SEC · 2023년 Rule 2a-7 개정 의결','https://www.sec.gov/newsroom/press-releases/2023-129'],
    ['미국 SEC · 유동자산과 준수일(II.C·II.H)','https://www.sec.gov/files/rules/final/2023/33-11211.pdf#page=94']
  ]],
  ['국가별 지급준비제도',[
    ['BIS · 각국 중앙은행의 통화정책 운영체계','https://www.bis.org/committees/mc/compendium/currencies'],
    ['미 연준 · 2020년 3월 지준율 변경','https://www.federalreserve.gov/monetarypolicy/reservereq.htm'],
    ['캐나다은행 · 지준 폐지 일정, 각주 5','https://www.bankofcanada.ca/wp-content/uploads/2010/06/r992a.pdf#page=7'],
    ['ECB · 최저지급준비율','https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me/html/minimum_reserve_req.en.html'],
    ['스웨덴 중앙은행 · 무이자 예치 제도','https://www.riksbank.se/en-gb/markets/interest-free-deposits-deposit-requirement/']
  ]],
  ['제도의 출발과 예금보험 · 1863~1934년',[
    ['연준 역사자료 · 국법은행법','https://www.federalreservehistory.org/essays/national-banking-acts'],
    ['미 국가통화위원회 · 뉴욕 신탁회사 지준, pp. 129~130','https://fraser.stlouisfed.org/title/state-banks-trust-companies-since-passage-national-bank-act-657/fulltext'],
    ['연준 역사자료 · 1907년 공황','https://www.federalreservehistory.org/essays/panic-of-1907'],
    ['1913년 Federal Reserve Act 제19조','https://fraser.stlouisfed.org/title/federal-reserve-act-975/fulltext'],
    ['1917년 6월 21일 연준법 개정','https://www.govinfo.gov/content/pkg/STATUTE-40/pdf/STATUTE-40-Pg232.pdf#page=8'],
    ['연준 역사자료 · 1933년 은행 휴업','https://www.federalreservehistory.org/essays/bank-holiday-of-1933'],
    ['연준 역사자료 · FDIC 창설과 보장 개시','https://www.federalreservehistory.org/essays/glass-steagall-act']
  ]],
  ['도매자금 이탈과 디지털 인출 · 1984~2023년',[
    ['연준 · Continental Illinois 자금 이탈','https://www.federalreserve.gov/econresdata/feds/2016/files/2016003pap.pdf#page=11'],
    ['연준 역사자료 · 전산 이체를 통한 인출','https://www.federalreservehistory.org/essays/continental-illinois'],
    ['SEC · 베어스턴스 유동성(2008.03.20)','https://www.sec.gov/news/press/2008/2008-48.htm'],
    ['SEC · 2008년 프라임 MMF 환매, 각주 74','https://www.sec.gov/files/rules/final/2014/33-9616.pdf#page=30'],
    ['SEC · 2012년 MMF 실증 연구','https://www.sec.gov/news/studies/2012/money-market-funds-memo-2012.pdf'],
    ['FSB · 2020년 3월 시장 경색','https://www.fsb.org/2020/11/holistic-review-of-the-march-market-turmoil/'],
    ['영란은행 · 2022년 12월 금융안정보고서 5장, LDI','https://www.bankofengland.co.uk/financial-stability-report/2022/december-2022'],
    ['연준 · SVB 감독보고서(2023.04.28)','https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf#page=18'],
    ['연준 감찰실 · SVB 유출액과 인출 대기액(2023.09.25)','https://oig.federalreserve.gov/reports/board-material-loss-review-silicon-valley-bank-sep2023.pdf#page=15']
  ]],
  ['뱅크런과 현금재고 이론 · 학술 원문',[
    ['Diamond & Dybvig (1983) · Bank Runs, Deposit Insurance, and Liquidity · 미니애폴리스 연은 재수록','https://www.minneapolisfed.org/research/quarterly-review/bank-runs-deposit-insurance-and-liquidity'],
    ['Goldstein & Pauzner (2005) · Demand–Deposit Contracts and the Probability of Bank Runs · 저자 공개 PDF','https://www.dropbox.com/scl/fi/klhw5sxdlwn69ediq565d/bankruns-published.pdf?rlkey=h03d5lhla8ein83xxiu0fjiwt&dl=1'],
    ['Miller & Orr (1966) · A Model of the Demand for Money by Firms · JSTOR 원문(기관 인증이 필요할 수 있음)','https://www.jstor.org/stable/1880728'],
    ['Miller & Orr · 논문 서지와 출판사 경로','https://ideas.repec.org/a/oup/qjecon/v80y1966i3p413-435..html'],
    ['Charles Goodhart (2008) · Liquidity risk management, p. 41','https://publications.banque-france.fr/sites/default/files/medias/documents/financial-stability-review-11_2008-02.pdf#page=51']
  ]]
];

function checklist(firm) {
  const items = [
    ['자금 원장','기간물 상환·공모주 청약·결산의 확정 시점과 취소 내역을 대조하고 수시물 순유출만 재집계했는가?'],
    ['고객 집중도','상위 법인 동시 인출과 개인 CMA 이탈을 구분해 장중 최대 부족액을 산출했는가?'],
    ['당일 지급','RP 마감 전후와 휴일을 나누고, 지급 시각 전 입금이 확인된 원화만 합산했는가?'],
    ['보충 재원','담보 중복을 제거하고 해외 RP·환전·증거금 반영 후 원화 입금까지 정기적으로 검증했는가?'],
    ['복원 절차','경보별 의사결정자·조달 한도·현금 복원 기한과 정상화 조건을 정했는가?'],
    ['비율·손익','1개월·3개월 비율을 각각 지키며 조달비·헤지비·비상 매각비용을 반영했는가?']
  ];
  return section(5,'완충기준 변경 전 확인할 여섯 가지',`
    <div class="cb-listhead"><span>검토 표시 · 이 화면을 나가면 초기화됩니다.</span>
      <output aria-live="polite" id="cb-count">0 / ${items.length} 확인</output></div>
    <div class="cb-checks">${items.map(([item,description])=>`<label>
      <input type="checkbox" data-cb-check><span><b>${item}</b>${description}</span></label>`).join('')}</div>
    <h3>당사 자료와 조문 바로가기</h3>
    <nav class="cb-jumps" aria-label="당사 원자료">
      ${rateLink('quarterly-funding','분기별 수신 집계')}${rateLink('cash-buffer','2026.12.10 외화 보유액')}${rateLink('daily-outflow','일별 수신 변동·순위')}
      <a href="?q=guide-demand-note-cash-buffer#questions" data-qa-jump="guide-demand-note-cash-buffer">수시물 10% 관련 Q&amp;A</a>
      ${firm?`<a href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${encodeURIComponent(firm.rceptNo)}" target="_blank" rel="noopener noreferrer">한국투자증권 2026년 3분기보고서</a>`:''}
    </nav>
    <nav class="cb-jumps" aria-label="금융투자업규정 조문">
      ${ruleLink('제4-102조의8','제4-102조의8 제6항 · 단기금융업무')}
      ${ruleLink('제5-23조의2','제5-23조의2 · RP 매도')}
      ${ruleLink('제7-16조','제7-16조 · 원화 MMF')}
    </nav>
    <h3>법령·감독 자료와 연구 문헌</h3>
    <div class="cb-refs">${references.map(([title,links],i)=>`<details${i?'':' open'}><summary>${title}</summary><ul>
      ${links.map(([label,url])=>`<li><a target="_blank" rel="noopener noreferrer" href="${url.replaceAll('&','&amp;')}">${label.replaceAll('&','&amp;')}</a></li>`).join('')}
    </ul></details>`).join('')}</div>
    <footer><a class="btn" href="#pension-risk">← 리스크점검 체크리스트로 돌아가기</a>
      <a class="btn primary" href="#rate-response">금리 환경 대응 보고서 보기 →</a></footer>
  `);
}

export function renderCashBufferReport(D={}) {
  const firm=D.promNoteDart202609?.find(f=>f.firm==='한국투자증권');
  return `<div class="rr-page cb-report" id="cash-buffer-report">
    ${reportNavigation(steps)}
    ${overview()}
    ${regulationComparison()}
    ${runHistory()}
    ${frameworks(firm)}
    ${observations(D)}
    ${designCases()}
    ${checklist(firm)}
  </div>`;
}

export function bindCashBufferReport() {
  const root=document.getElementById('cash-buffer-report');
  if(!root) return;
  const nav=bindReportNavigation(root,root.querySelector('.cb-overview'));
  const tabs=[...root.querySelectorAll('[data-cb-case]')];
  const checks=[...root.querySelectorAll('[data-cb-check]')];
  const count=root.querySelector('#cb-count');
  const panels=tabs.map(t=>root.querySelector('#'+t.getAttribute('aria-controls')));
  function select(index, focus=false) {
    tabs.forEach((t,i)=>{
      t.setAttribute('aria-selected',String(i===index));
      t.tabIndex=i===index?0:-1;
      panels[i].hidden=i!==index;
    });
    if(focus) tabs[index].focus();
  }
  function onClick(event) {
    const tab=event.target.closest('[data-cb-case]');
    if(tab) select(tabs.indexOf(tab));
  }
  function onKey(event) {
    const i=tabs.indexOf(event.target);
    if(i<0) return;
    const keys={ArrowRight:(i+1)%tabs.length, ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    select(keys[event.key],true);
  }
  function updateCount() {
    count.textContent=`${checks.filter(c=>c.checked).length} / ${checks.length} 확인`;
  }
  updateCount();
  root.addEventListener('click',onClick);
  root.addEventListener('keydown',onKey);
  root.addEventListener('change',updateCount);
  return ()=>{
    root.removeEventListener('click',onClick);
    root.removeEventListener('keydown',onKey);
    root.removeEventListener('change',updateCount);
    nav.cleanup();
  };
}

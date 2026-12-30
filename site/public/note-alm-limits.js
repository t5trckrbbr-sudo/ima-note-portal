// Public disclosures only. Keep limits, stress assumptions and observed positions separate.
const sec = 'https://www.sec.gov/Archives/edgar/data/';
const filings = {
  boston: [sec+'1331463/000133146326000219/fhlbbost-20260930.htm','보스턴 2026.3Q 표 17'],
  fhfa: ['https://www.fhfa.gov/advisory-bulletin/ab-2018-07#page=5','FHFA 지침 5쪽'],
  hdfc: [sec+'1144967/000119312526322004/d88195d20f.htm','HDFC 2026.3 37·227쪽'],
  asb: ['https://www.asb.co.nz/content/dam/asb/documents/legal/disclosurestatements/2026/asb-disclosure-statement-and-annual-report-june-2026-v2.pdf#page=65','ASB 2026.6 63~64·100쪽'],
  td: [sec+'947263/000094726326000100/ex992.htm','TD 2026.10 83·89~90쪽'],
  nomura: [sec+'1163653/000119312526277134/d116282d20f.htm','노무라 2026.3 86~92쪽'],
  db: [sec+'1159508/000115950826000017/db-20251231.htm','도이체방크 2025.12 97~99·177쪽'],
  mac: ['https://www.macquarie.com/assets/macq/investor/reports/2026/macquarie-group-fy26-annual-report.pdf#page=242','맥쿼리 2026.3 33·242~243쪽'],
  ms: [sec+'895421/000089542126000293/ms-20260930.htm','모건스탠리 2026.3Q 22쪽'],
  msk: [sec+'895421/000089542126000086/ms-20251231.htm','2025.12 47~49쪽'],
  fnb: [sec+'37808/000003780826000029/fnb-20260930.htm','F.N.B. 2026.3Q 표 28~30'],
  nat: [sec+'844150/000110465926016245/nwg-20251231x20f.htm','냇웨스트 2025.12 115쪽'],
  fit: [sec+'35527/000003552726000243/fitb-20260930.htm','피프스서드 2026.3Q 표 47·50']
};
function sources(...keys) {
  return '<span class="alm-refs">'+keys.map(key=>{
    const [url,title] = filings[key];
    return `<a href="${url}" target="_blank" rel="noopener">${title}</a>`;
  }).join('')+'</span>';
}

export function globalLimits() {
  return `<section class="panel rr-section" data-rr-panel="4" aria-labelledby="alm-limits">
    <div class="alm-topic">글로벌 금융기관 11곳 · 공시 기준 2025.12~2026.10</div>
    <h2 id="alm-limits">자산이 돌아오기 전에 갚아야 할 돈을 어디까지 허용할까?</h2>
    <p>단기 조달에 얼마나 의존하는지, 시장이 막혀도 얼마나 버틸지, 금리 변동으로 이익이 얼마나 줄어도 되는지를 나눠 본다. 각 기관의 한도와 실제 장부 수치는 구분해서 읽어야 한다.</p>
    <h3>만기별 부족액을 직접 제한하는 사례</h3>
    <p>미국 <b>보스턴 연방주택대출은행</b>은 회원 금융회사에 자금을 공급하는 특수 도매금융기관이다. 만기도래 부채가 예상 자산 회수액을 얼마나 초과하는지 총자산 대비로 관리한다.</p>
    <div class="alm-table-wrap" role="region" aria-label="보스턴 조달갭 한도와 실적" tabindex="0"><table class="alm-table">
      <caption>총자산 대비 조달갭 · 부족할수록 양수</caption>
      <thead><tr><th scope="col">측정 기간</th><th scope="col">감독상 설정 범위</th><th scope="col">기관 한도</th><th scope="col">2026.9 말 실적</th></tr></thead>
      <tbody><tr><th scope="row">3개월 (90일)</th><td>10~20%</td><td><b>15%</b></td><td>0.4%</td></tr>
      <tr><th scope="row">1년 (360일)</th><td>25~35%</td><td><b>30%</b></td><td>20.4%</td></tr></tbody>
    </table></div>
    <p class="alm-caption">조달갭 = (만기도래 금융부채 − 예상 만기도래 금융자산) ÷ 총자산. 주택담보대출 등의 조기상환을 반영한 월말 비율의 최근 3개월 평균이다. 감독지침의 부호를 은행 공시에 맞췄다.</p>
    <p>미국 연방주택금융청(FHFA)은 경기 하강기에 단기차입 의존과 차환 부담이 커지는 것을 막기 위해 시장 여건별로 한도 범위를 제시한다. 15%와 30%를 당사 발행어음에 적용할 근거는 없다.</p>
    ${sources('boston','fhfa')}
    <dl class="alm-questions alm-institutions">
      <div><dt>인도 HDFC은행<br><small>감독 기준</small></dt><dd>인도 중앙은행은 누적 유출액에서 누적 유입액을 뺀 부족분을 <b>누적 유출액</b>과 비교한다. 당일 5%, 7일 10%, 14일 15%, 28일 20% 이내로 관리한다. 첫 주에 1조 원을 갚는다면 허용 부족액은 1,000억 원이다.${sources('hdfc')}</dd></div>
      <div><dt>뉴질랜드 ASB은행<br><small>규제와 실적</small></dt><dd>유동자산에 위기 시 예상 순유입을 더해 <b>총조달액</b>으로 나눈다. 매 영업일 말 1주·1개월 비율 모두 0% 이상이어야 한다. 2026년 6월 말 종료 분기 평균은 각각 7.9%와 7.3%였다. 이사회는 자체·업권 위기를 시험해 더 엄격한 내부 기준을 정한다. 기간별 도매조달 만기 상한액은 공개하지 않았다.${sources('asb')}</dd></div>
    </dl>

    <h3>조달시장이 막히면 얼마나 버텨야 할까?</h3>
    <p>같은 회사라도 위기의 강도에 따라 대응 기간이 다르다. 다음 기간은 스트레스 시험의 가정으로, 자산과 부채의 평균 만기 차이를 뜻하지 않는다.</p>
    <dl class="alm-questions alm-institutions">
      <div><dt>일본 노무라<br><small>30일과 1년</small></dt><dd>신규 무담보 조달과 자산 매각이 막히면 <b>시장 경색은 1년, 자사 신용 불안까지 겹치면 30일</b>의 최대 누적 순유출을 본다. 2026년 3월 말 유동성 포트폴리오와 추가 담보로 쓸 수 있는 자산은 13.70조 엔으로, 1년 내 만기 무담보부채 6.14조 엔의 223%였다. 이 비율은 실제 잔액 비교다.${sources('nomura')}</dd></div>
      <div><dt>캐나다 TD<br><small>90일</small></dt><dd>도매조달 중단, 예금 이탈, 대출 약정 인출과 추가 담보 요구가 겹치는 90일을 견디도록 한다. <b>내부 필요액과 규제 최저치에 자체 여유분을 더한 금액 중 큰 쪽</b>을 적용한다. 2026년 10월 말 기업어음(CP) 중 잔존 3개월까지의 두 구간은 32.1%였다. 신규 발행 비중과는 다르다. 같은 달 종료 분기의 평균 유동성커버리지비율(LCR)은 132%, 기말 순안정자금조달비율(NSFR)은 116%였다. 두 공시 실적과 90일 자체 기준은 구분한다.${sources('td')}</dd></div>
      <div><dt>독일 도이체방크<br><small>3개월과 12개월</small></dt><dd>집중 대응이 필요한 첫 3개월에 장중 지급과 담보 부담을 반영하고 그룹·미국 법인에는 12개월 한도도 둔다. 2025년 말 시장 경색과 심각한 등급 하락을 가정한 전 통화 합산 결과는 <b>대응 재원 3,250억 − 예상 부족액 2,310억 = 잉여 940억 유로</b>였다.${sources('db')}</dd></div>
      <div><dt>호주 맥쿼리<br><small>12개월</small></dt><dd>도매조달 전면 중단, 예금 이탈과 추가 담보 요구가 겹치는 12개월을 가정한다. 현금과 유동자산이 이때 필요한 최소액을 항상 웃돌아야 한다. 기간물 자산은 잔존 1년 초과 조달과 안정적인 예금·자본 등으로 뒷받침한다.${sources('mac')}</dd></div>
      <div><dt>미국 모건스탠리<br><small>자산 보유기간</small></dt><dd>조달기간이 자산의 <b>예상 보유기간 이상</b>이 되도록 관리한다. 유동성이 낮은 자산은 장기 담보조달 요건을 두고 월별 만기와 투자자 집중을 제한한다. 구체적인 상한은 공개하지 않았다.${sources('ms','msk')}</dd></div>
    </dl>
    <aside class="alm-note">
      <h3>정기예금 만기를 약 두 달 늘린 미국 F.N.B.의 사례</h3>
      <p>2026년 첫 9개월 동안 정기예금 평균 만기를 늘렸다. 같은 기간 단기차입이 늘고 예상 조기상환과 유가증권 만기도래가 줄었다. <b>1년 누적 유동성갭은 총자산의 −2.2%에서 −4.4%로 확대됐다.</b> 이 표에서는 자산 유입보다 부채 유출이 크면 음수다.</p>
      <div class="alm-table-wrap" tabindex="0" role="region" aria-label="F.N.B. 기간별 유동성갭"><table class="alm-table">
        <caption>2026.9 말 장부 추정치 · 내부 한도 미공개</caption>
        <thead><tr><th scope="col">누적 기간</th><th scope="col">1개월</th><th scope="col">3개월</th><th scope="col">6개월</th><th scope="col">12개월</th></tr></thead>
        <tbody><tr><th scope="row">유동성갭 / 총자산</th><td>+0.2%</td><td>−2.0%</td><td>−3.1%</td><td>−4.4%</td></tr></tbody>
      </table></div>
      <p>1년 내 회수하는 원금은 상환액보다 23.04억 달러 적었다. 반면 부외거래를 포함해 같은 기간 금리를 다시 정하는 자산은 부채보다 6.32억 달러 많았다. 금리 변동을 줄여도 상환일에 돈을 구해야 하는 위험은 남는다.</p>
      ${sources('fnb')}
    </aside>
    <details class="alm-sources"><summary>영국 냇웨스트 · 고객이 실제로 머무는 기간을 반영하면?</summary>
      <p>2025년 말 계약만기 1년 미만 고객 예금 4,420억 파운드에서 대출 700억 파운드를 빼면 3,720억 파운드다. 금리 변동기를 포함한 과거 고객 행동을 반영하면 같은 구간의 차이는 30억 파운드로 줄어든다. 환매조건부거래를 제외한 예금·대출 비교다.</p>
      <p>은행의 재무상태표위원회가 행동 가정을 승인한다. 당사도 고객군별 중도해지와 재예치 이력이 있어야 실제로 남는 잔액을 추정할 수 있다.</p>${sources('nat')}
    </details>
    <h3>미국 피프스서드 · 이익과 경제가치에 별도 손실 한도 적용</h3>
    <div class="alm-table-wrap" tabindex="0" role="region" aria-label="피프스서드 금리 충격별 내부 한도와 계산 결과"><table class="alm-table">
      <caption>2026.9 말 장부 모형 · 금리 상승과 하락을 각각 시험</caption>
      <thead><tr><th scope="col">측정 항목</th><th scope="col">내부 감소 한도</th><th scope="col">2%p 상승</th><th scope="col">2%p 하락</th></tr></thead>
      <tbody><tr><th scope="row">순이자이익 1~12개월</th><td><b>9%</b></td><td>+0.18%</td><td>−2.26%</td></tr>
      <tr><th scope="row">순이자이익 13~24개월</th><td><b>15%</b></td><td>+2.37%</td><td>−8.30%</td></tr>
      <tr><th scope="row">자기자본 경제가치</th><td><b>12%</b></td><td>−5.04%</td><td>+1.74%</td></tr></tbody>
    </table></div>
    <p>순이자이익(NII)은 12개월에 걸쳐 금리가 움직일 때와 고정될 때를 비교한다. 경제가치(EVE)는 금리가 즉시 바뀔 때 자산과 부채 등의 순현재가치 변화를 본다. 12%의 분모는 충격 전 EVE다. 당사 검토안의 ΔEVE/배분자본과 분모가 다르다.</p>
    ${sources('fit')}
  </section>`;
}

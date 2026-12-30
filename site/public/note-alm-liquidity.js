// 2026.09 separate accounts, 억 원. Korea Investors Service, December rating reports.
// Financing instruments and contractual maturities are two overlapping classifications.
const reports = [
  // firm, short, unmatched, equity, 3m assets, 3m liabilities, contingencies, file, appraisal date, funding/liquidity pages
  ['한국투자',357142,424302,135522,677602,577074,66846,'20261218-18','20261218',9,10],
  ['KB',195079,271239,88643,386637,324856,44611,'20261209-44','20261209',9,9],
  ['키움',92697,145200,76201,621481,534212,45747,'20261218-22','20261218',9,9],
  ['NH투자',149387,250191,100985,455999,374993,49213,'20261223-6','20261222',9,9],
  ['신한투자',60861,110459,59273,271564,218894,31739,'20261214-20','20261211',10,10],
  ['하나',71083,130425,71124,343097,286254,42264,'20261215-15','20261214',8,9],
  ['삼성',59763,110761,84675,441853,375553,43801,'20261208-7','20261207',8,7],
  ['미래에셋',173712,325074,105864,699112,607261,12188,'20261208-15','20261208',10,10],
  ['메리츠',34251,121211,84664,406832,343710,72798,'20261214-7','20261214',10,11]
];

export const fundingPeers = reports.map(([name,short,unmatched,equity,assets,liabilities,contingent,file,date,fundingPage,liquidityPage])=>({
  name,short,unmatched,equity,assets,liabilities,contingent,
  share:100*short/unmatched, leverage:100*short/equity,
  coverage:100*assets/liabilities, adjusted:100*assets/(liabilities+contingent),
  url:`https://www.kisrating.com/fileDown.do?menuCd=R8&gubun=2&fileName=rs${file}.pdf&writedate=${date}`,
  fundingPage,liquidityPage
})).sort((a,b)=>b.share-a.share);

const bok = 'https://www.bok.or.kr/portal/bbs/P0000593/view.do?nttId=11068040&menuNo=200068';
const dart = 'https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261113001340';
const pct = v=>v.toFixed(1)+'%';
const eok = v=>v.toLocaleString('ko-KR');
const trn = v=>(v/10000).toFixed(2)+'조 원';
const link = (url,label)=>`<a href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener">${label}</a>`;
const median = key=>fundingPeers.map(r=>r[key]).sort((a,b)=>a-b)[Math.floor(fundingPeers.length/2)];

function sectorTest() {
  // BOK figure II-1-21, trillion KRW, rounded to one decimal in the source.
  const outflow=403.3, available=465.4;
  return `<figure class="alm-example alm-bok">
    <figcaption><b>한국은행 유동성 스트레스 테스트</b><span>증권사 48개사 합산 · 3개월</span></figcaption>
    <p>2022년 하반기 부동산 PF 사태를 참고해 시장성 차입의 차환 실패, 채무보증 이행, 투자자금 이탈이 겹치는 상황을 가정했다.</p>
    <div class="alm-stress">
      <div><span>예상 자금유출액</span><strong>${outflow}조 원</strong></div>
      <div><span>확보 가능한 유동성</span><strong>${available}조 원</strong></div>
      <div><span>유동성 확보비율</span><strong>${pct(100*available/outflow)}</strong></div>
    </div>
    <p>업권 전체의 확보 가능액은 예상 유출액보다 <b>${(available-outflow).toFixed(1)}조 원</b> 많았다. 다만 <b>일부 증권사는 확보비율이 100%를 밑돌았다.</b> 한은은 개별 회사명과 회사별 결과를 공개하지 않았다.</p>
    <p class="alm-caption">${link(bok,'한국은행 금융안정보고서 · 2026.12.23')} 110쪽 주 28, 111쪽 그림 Ⅱ-1-21 · 확보비율 = 3개월 내 확보 가능액 ÷ 같은 기간 예상 유출액</p>
  </figure>`;
}

function peerChart() {
  const share=median('share'), leverage=median('leverage');
  const bar=(value,mid,scale)=>`<td><div><span aria-hidden="true" style="--mid:${100*mid/scale}%"><i style="width:${100*value/scale}%"></i></span><b>${pct(value)}</b></div></td>`;
  return `<table class="alm-peers">
    <caption>2026년 9월 말 별도 기준 · 9사 중간값은 각 열의 세로선으로 표시</caption>
    <thead><tr><th scope="col">증권사</th>
      <th scope="col">단기성 차입 ÷ 비매칭 차입<small>중간값 ${pct(share)}</small></th>
      <th scope="col">단기성 차입 ÷ 자기자본<small>중간값 ${pct(leverage)}</small></th>
    </tr></thead>
    <tbody>${fundingPeers.map(r=>`<tr${r.name==='한국투자'?' class="alm-own"':''}><th scope="row">${r.name}</th>${bar(r.share,share,100)}${bar(r.leverage,leverage,300)}</tr>`).join('')}</tbody>
  </table>
  <p class="alm-caption">막대 눈금은 왼쪽 0~100%, 오른쪽 0~300%다. 한국신용평가의 조달구조 표에서 단기성 차입액을 각 분모로 나눴다. 중간값은 당사를 포함한 9개사 비율의 중앙값이다.</p>`;
}

function evidenceTables() {
  function source(r,page) {
    return link(r.url+'#page='+page,r.name+' '+page+'쪽');
  }
  return `<details class="alm-sources"><summary>9개사 조달금액과 한국신용평가 원문 보기</summary>
    <p>단기성 차입은 콜머니, 기타차입금(CP 등), 단기사채, 발행어음의 합계다. 비매칭 차입은 차입부채에서 환매조건부매도(RP), 매도증권, 매도파생결합증권을 제외한 금액이다.</p>
    <div class="alm-table-wrap" tabindex="0" role="region" aria-label="9개사 조달금액">
    <table class="alm-table"><caption>2026년 9월 말 · 별도 · 억 원 · 12월 발간 보고서</caption>
      <thead><tr><th scope="col">조달구조 원문</th><th scope="col">단기성 차입</th><th scope="col">비매칭 차입</th><th scope="col">자기자본</th></tr></thead>
      <tbody>${fundingPeers.map(r=>`<tr><th scope="row">${source(r,r.fundingPage)}</th><td>${eok(r.short)}</td><td>${eok(r.unmatched)}</td><td>${eok(r.equity)}</td></tr>`).join('')}</tbody>
    </table></div>
    <p>${link(dart,'한국투자증권 3분기보고서 · 별도 주석 18')}에서 콜머니 26,200억 원, 기업어음 64,428억 원, 전자단기사채 21,800억 원, 발행어음 244,714억 원을 합산해 검산했다. 당사 기업어음은 한신평의 기타차입금에 해당한다.</p>
  </details>
  <details class="alm-sources"><summary>우발부채를 반영하면 9개사의 3개월 유동성은 어떻게 달라질까?</summary>
    <p>일반 유동성비율은 3개월 내 만기도래 자산(A)을 같은 기간 만기도래 부채(B)로 나눈 값이다. 조정유동성비율은 분모에 우발부채(C) 전액을 더한다. 단기성 차입과 B는 일부 겹치므로 합산하지 않는다.</p>
    <div class="alm-table-wrap" tabindex="0" role="region" aria-label="9개사 일반 및 조정 유동성비율">
    <table class="alm-table"><caption>한국신용평가 · 2026년 9월 말 별도 · 금액은 억 원</caption>
      <thead><tr><th scope="col">유동성 원문</th><th scope="col">자산 A</th><th scope="col">부채 B</th><th scope="col">우발부채 C</th><th scope="col">일반 A/B</th><th scope="col">조정 A/(B+C)</th></tr></thead>
      <tbody>${fundingPeers.map(r=>`<tr><th scope="row">${source(r,r.liquidityPage)}</th><td>${eok(r.assets)}</td><td>${eok(r.liabilities)}</td><td>${eok(r.contingent)}</td><td>${pct(r.coverage)}</td><td>${pct(r.adjusted)}</td></tr>`).join('')}</tbody>
    </table></div>
    <p>예컨대 메리츠증권은 단기성 차입 비중이 낮아도 우발부채를 전액 반영하면 조정비율이 100% 아래로 내려간다. 한신평은 12월 퇴직연금 ELB 만기 집중과 담보조달 여력을 함께 고려했다. 이 비율만으로 한은의 미달 회사나 규제 위반 여부를 판정할 수 없다.</p>
  </details>`;
}

export function liquidityReview() {
  const kis=fundingPeers.find(r=>r.name==='한국투자');
  const notes=244714;
  return `<section class="panel rr-section" data-rr-panel="4" aria-labelledby="alm-liquidity">
    <div class="alm-topic">한은 스트레스 테스트와 9개사 조달 구조 · 검토중</div>
    <h2 id="alm-liquidity">차환이 막히면 한국투자증권은 3개월을 버틸 수 있을까?</h2>
    ${sectorTest()}
    <h3>한국투자증권의 단기조달 의존도는 두 지표 모두 9개사 중 가장 높다</h3>
    <p>당사의 단기성 차입은 <b>${trn(kis.short)}</b>이다. 비매칭 차입 ${trn(kis.unmatched)}의 <b>${pct(kis.share)}</b>, 자기자본 ${trn(kis.equity)}의 <b>${pct(kis.leverage)}</b>에 해당한다. 비매칭 차입은 RP매도처럼 특정 운용자산에 대응하는 조달을 제외한 차입이다.</p>
    ${peerChart()}
    <p>9개사 중간값과 비교하면 비매칭 차입 대비 비율은 ${(kis.share-median('share')).toFixed(1)}%p, 자기자본 대비 비율은 ${(kis.leverage-median('leverage')).toFixed(1)}%p 높다. 당사 단기성 차입 중 발행어음은 <b>${trn(notes)}(${pct(100*notes/kis.short)})</b>이다. 이 분류는 조달수단을 기준으로 하므로 실제 3개월 만기도래액은 상환 일정에서 따로 확인해야 한다.</p>
    <p>당사의 3개월 유동성비율은 <b>${pct(kis.coverage)}</b>이고 우발부채 전액을 반영하면 <b>${pct(kis.adjusted)}</b>다. 두 수치는 9월 말 잔액으로 계산했다. 한은의 업권 확보비율과는 분모와 분자가 모두 달라, 당사가 위기 때 3개월 동안 지급할 수 있는지는 이 표만으로 판단하기 어렵다.</p>
    ${evidenceTables()}
    <aside class="alm-note alm-mismatch">
      <h3>1년물 비중을 늘리면 만기 미스매치가 해소될까?</h3>
      <p>발행어음은 최장 1년이다. 3개월물을 1년물로 바꿔도 위 두 차입 비율은 그대로다. 3년 뒤 원금이 들어오는 기업금융 자산이라면 1년물로도 두 차례 차환해야 한다. 만기를 한 시점에 몰면 그날 필요한 자금은 오히려 커질 수 있다.</p>
      <p>${link(kis.url+'#page=9','한신평의 당사 평가')}는 장기 기업금융 운용에 따른 차환 위험과 함께 CMA 등 개인고객 기반, 유동채권, 은행·한국증권금융 차입한도를 고려해 유동성 대응능력을 양호하다고 봤다.</p>
      <p><b>확인할 질문</b> · 같은 자산을 두고 1년물 확대와 만기 분산 중 어느 쪽이 7·30·90·180일 최대 부족액을 더 줄일까? 날짜별 만기도래액에서 재예치액을 빼고 수시물 이탈액과 보증 이행액을 더한다. 누적 유출액이 자산 회수액과 실제 쓸 수 있는 현금·비상조달액을 얼마나 초과하는지 일별로 확인한다. 적정 비중은 아직 정하지 않았다.</p>
    </aside>
  </section>`;
}

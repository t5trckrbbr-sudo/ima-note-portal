import {reportNavigation,bindReportNavigation} from './report-navigation.js';
import {riskByline,reviewStatus} from './risk-byline.js';
import {dealerReview,bindDealerReview} from './note-alm-cases.js';
import {simulate} from './ks-stress-model.js';
import {stressView,bindStressView,effects,amount,percent} from './ks-stress-view.js';

const title='증권사·IB 위기 사례와 한국투자증권 위기 시나리오';
const steps=['위기 경로','IB 위기와 생존','당사 자산·부채','지급 시험','ALM 시사점','근거와 범위'];
const base=simulate();
const first=base.periods[0];
const panel=(i,id,heading,body)=>`<section class="panel rr-section ks-section" data-rr-panel="${i}" aria-labelledby="${id}">
  <div class="alm-topic">0${i+1}  ·  ${steps[i]}</div><h2 id="${id}">${heading}</h2>${body}</section>`;
const jump=(i,text,primary=false)=>`<button type="button" class="btn${primary?' primary':''}" data-ks-step="${i}">${text}</button>`;
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const dart='https://dart.fss.or.kr/dsaf001/main.do?rcpNo=20261113001340';
const kis='https://www.kisrating.com/fileDown.do?menuCd=R8&amp;gubun=2&amp;fileName=rs20261218-18.pdf&amp;writedate=20261218';
const table=(caption,headers,rows)=>`<div class="alm-table-wrap ks-scroll" tabindex="0" role="region" aria-label="${caption}"><table class="alm-table"><caption>${caption}</caption>
  <thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(([k,...rest])=>`<tr><th scope="row">${k}</th>${rest.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const points=entries=>`<dl class="ks-points">${entries.map(([name,copy])=>`<div><dt>${name}</dt><dd>${copy}</dd></div>`).join('')}</dl>`;

function pathways(){
  const paths=[
    ['자산 회수 지연','기업대출 회수와 인수한 자산의 재매각이 늦어진다. 보유 CP와 전단채도 제값에 팔기 어렵다.'],
    ['조달 이탈','발행어음 고객이 만기에 돈을 찾는다. 기관은 콜머니 한도를 줄이고 신규 단기채 매입을 꺼린다.'],
    ['추가 지급','거래처의 차환 실패로 매입확약이 발동한다. 시장 가격이 급변하면 청산기관도 추가 담보를 요구할 수 있다.']
  ];
  return panel(0,'ks-path','한투가 빌리기도, 자산을 팔기도 어려워진다면?',`
    <p>먼저 시험할 경로는 <b>거액 기업금융의 회수 지연과 단기 신용시장 경색이 겹치는 상황</b>이다. 당사는 기업어음(CP)과 전자단기사채를 발행하고, 다른 발행사의 같은 종류 채권에도 투자한다. 이 시장이 얼어붙으면 필요한 현금은 늘고 돈을 마련할 시간은 짧아진다.</p>
    <figure class="ks-flow">
      <figcaption><span>가상 발단</span>대형 인수금융의 차환·재매각 실패로 추가 손실 우려가 커진다</figcaption>
      <div class="ks-branches">${paths.map(([name,copy])=>`<div><b>${name}</b><p>${copy}</p></div>`).join('')}</div>
      <div class="ks-clock">결제 마감 전까지 원화를 확보할 수 있는가?</div>
      <div class="ks-outcomes">
        <div><b>확보하면</b><p>미담보 채권으로 조달하고 약정대출을 실행해 결제를 마친다. 그 사이 손실을 확인하고 필요하면 자본을 보강한다.</p></div>
        <div><b>확보하지 못하면</b><p>자산을 급매해 손실이 늘고 한도가 더 줄 수 있다. 긴급 지원이나 매각도 무산되면 지급불능과 영업 중단으로 이어질 수 있다.</p></div>
      </div>
    </figure>
    <p class="alm-caption">위기 발생을 예측하거나 파산 확률 순위를 매긴 결과가 아니다. 한국신용평가는 2026년 12월 18일 대체 조달 수단 등을 감안해 당사 유동성 대응능력을 양호하게 평가했다.</p>
    <div class="alm-actions">${jump(3,'당사 원화 지급 시험',true)}${jump(1,'역사적 사례 22곳')}</div>
    <h3>다른 사건으로도 같은 결제 압박이 생긴다</h3>
    ${points([
      ['시장 급변','환율·금리·주가 급변으로 담보 요구가 먼저 커질 수 있다. MF글로벌 사례처럼 최종 손실이 확정되기 전에도 현금이 필요하다.'],
      ['회사 신뢰 하락','금융사고나 예상 밖의 손실 공시를 가정한다. 시장 전체가 정상이어도 당사 고객과 거래 상대방이 동시에 이탈할 수 있다. 크레디트스위스처럼 환전 경로가 막힐 위험도 확인한다.'],
      ['자본 손상','베어링스처럼 손실 자체가 자본을 훼손한 경우에는 차입만으로 영업을 유지하기 어렵다. 나이트캐피털은 긴급 증자로 당장의 파산을 피했다.']
    ])}
  `);
}

function balance(){
  return panel(2,'ks-book','단기 신용시장이 막히면 자산과 부채가 함께 영향을 받는다',`
    <p><b>2026년 9월 말 한국투자증권 별도</b> 자산 124.49조 원, 부채 110.94조 원, 자기자본 13.55조 원을 기준으로 삼았다. 11월 증자 0.65조 원과 회사채 신규 발행 0.50조 원은 소급하지 않았다.</p>
    <figure class="alm-example ks-book-chart">
      <figcaption><b>같은 단기시장을 통한 투자와 조달</b><span>단위 조 원 · 장부 잔액</span></figcaption>
      ${[['투자',6.283457559,5.985096025],['조달',6.4428,2.18]].map(([label,cp,st])=>`<div class="ks-dual">
        <strong>${label}</strong><div><div class="ks-split" aria-hidden="true"><i style="width:${cp/12.268553584*100}%"></i><i style="width:${st/12.268553584*100}%"></i></div><small>CP ${cp.toFixed(2)} · 전단채 ${st.toFixed(2)}</small></div>
        <b>${(cp+st).toFixed(2)}조</b></div>`).join('')}
      <p class="alm-take">보유 채권과 자사 발행물은 거래 상대방과 만기가 다르다. 자산 쪽 12.27조 원을 당장 회수해 조달 쪽 8.62조 원을 상환할 수 있다고 가정하지 않는다.</p>
    </figure>
    ${points([
      ['발행어음 24.47조 원','한신평에 따르면 1일 이하 조달 비중은 약 50%다. 운용 포트폴리오의 기업금융 비중은 약 55%다. 단기 자금이 이탈할 때 장기 기업대출은 즉시 회수하기 어렵다.'],
      ['단기성 차입 35.71조 원','발행어음, 콜머니 2.62조 원, CP와 전단채의 합계다. 비매칭 차입의 84.2%, 자기자본의 263.5%다. 수단별 잔액이므로 전액을 익일 상환액으로 쓰지 않는다.'],
      ['현금성자산 1.65조 원','현금 및 예치금 15.02조 원 중 사용제한 예치금이 13.30조 원이다. 나머지 약 1.72조 원 중 현금 및 현금성자산만 선택했다. 통화와 입금 시각을 고려한 실제 가용액은 미공개다.'],
      ['채권과 담보','당기손익 공정가치 측정 국채·지방채 4.41조 원과 특수채 4.83조 원을 기준으로 잡았다. RP 매도 20.61조 원에 연결된 담보가액만 21.04조 원이다. 이미 담보로 제공한 채권을 다시 재원으로 쓸 수 없다.'],
      ['우발부채 6.68조 원','사모사채 인수확약 4.12조 원과 대출채권 매입확약 1.49조 원 등이 있다. 확약 이행으로 채권을 받으면 현금이 먼저 나가고, 이후 회수하지 못한 금액이 손실이 된다.']
    ])}
    ${table('기말 잔액 중 만기 도래 원금 · 누적, 조 원',['구분','1일','10일','30일','90일'],[
      ['본사 CP·전단채','0 + 1.88','0.21 + 1.88','0.24 + 1.98','2.525 + 2.18'],
      ['증금 할인어음 차입','0.20','0.20','0.20','0.20'],
      ['원화 회사채','0','0','0.33','0.33'],
      ['확약 거래처 대조액','0','0.1965','1.4293','2.2759']
    ])}
    <p class="alm-caption">마지막 행은 거래처 발행분이다. 74개 거래처의 기한과 이름을 대조한 80건에 가정한 이행률을 곱한다. 본사 발행분과 구분하며 개별 계약의 발동 여부는 확인되지 않았다.</p>
    <div class="alm-actions">${jump(3,'이 장부로 지급 시험하기',true)}${jump(5,'만기표 대조 근거')}<a class="btn" href="?view=alm-liquidity#note-alm">한은·9사 비교</a></div>`);
}

function implications(){
  return panel(4,'ks-policy','1년물 1조 원을 더 조달하면 첫날 얼마를 덜 갚을까?',`
    <p>기존 조달 1조 원을 미리 1년물로 교체한 뒤 중도해지가 없다고 가정했다. 같은 1조 원이라도 교체 전 만기와 차환 가능성에 따라 첫날 효과가 달라진다.</p>
    <div id="ks-switch">${effects(base)}</div>
    <p>추가 이자비용은 신규 1년물 금리와 대체한 자금의 실효금리 차이로 계산한다. 금리 차가 연 10bp라면 1조 원당 연 10억 원이다. 첫날의 지급 부담 감소는 일시적인 자금 수요의 변화이며 연간 이익으로 더할 수 없다.</p>
    <h3>ALM 회의에서 확인할 세 가지</h3>
    ${points([
      ['조달 만기','같은 조달비용으로 어느 날의 최대 부족액을 더 줄일 수 있는지 비교한다. 새 1년물의 만기가 한 주에 몰리는지와 중도해지 가능성도 점검한다.'],
      ['당일 원화','미담보 채권별 매각·RP 가능 금액과 입금 시각, 은행 한도 중 확정 인출 가능액을 결제 시각별로 대조한다. 늦게 들어오는 원화는 앞선 지급에 쓰지 못한다.'],
      ['FTP와 성과','발행어음 이탈, 인수·매입확약, 파생거래 담보가 각각 자금 수요를 얼마나 늘렸는지 살핀다. 내부이전금리로 부과한 비용은 실제 현금 보유·만기 연장·한도 확보 비용과 대조하고 중복 부과를 피한다.']
    ])}
    <aside class="alm-note"><b>검토중</b> · 1년물 목표 비중과 FTP 가산폭은 정해지지 않았다. 비용을 부과한 뒤 실제로 당일 가용액이 늘고 최대 부족액이 줄었는지가 판단 기준이다.</aside>
    <div class="alm-actions">${jump(3,'지급 시험으로 돌아가기')}<a class="btn" href="?view=alm-crisis#note-alm">발행어음 ALM 쟁점</a><a class="btn" href="?view=alm-mix#note-alm">조달만기 비교</a></div>`);
}

function sources(){
  return panel(5,'ks-sources','공시에서 가져온 값과 가정한 값을 어떻게 구분했나?',`
    <h3>전사 3개월 유동성 지표는 별도로 검산했다</h3>
    <p>한신평의 3개월 유동성자산 67.7602조 원에서 유동성부채 57.7074조 원을 빼면 ${base.gap.toFixed(4)}조 원이다. 우발부채 6.6846조 원을 전액 반영하면 ${base.adjustedGap.toFixed(4)}조 원이 남고 조정유동성비율은 ${percent(base.coverage)}다.</p>
    <p>이 조건에서 유동성자산의 <b>${base.delayLimit.toFixed(2)}%</b>가 3개월 밖으로 밀리면 차액이 소진된다. 이 비율은 실제 회수 지연률이 아니다. 발행어음과 단기채가 부채에 포함되므로 앞의 지급 시험 결과와 합산하지 않는다.</p>
    ${points([
      [link(dart,'DART 분기보고서'),'한국투자증권 2026년 3분기, 11월 13일 제출. III.4-1 별도 재무상태표와 주석 4·5·18·29·30에서 현금·채권·차입·담보·약정을 확인했다.'],
      ['만기 원금','III.7 본사 전단채 2,702건 중 10월 1일 만기 18건은 1.88조 원이다. 10월 8일 전단채 0.20조 원의 구간이 잔존만기표와 다르고 CP 30일 누적도 명세 0.25조 원과 구간표 0.24조 원이 다르다. 이전 발행분이 누락될 수 있어 이후 누계는 별도 잔존만기표를 우선했다.'],
      ['약정의 범위','XI.2 채무보증 280건과 III.7의 본사 외 발행 명세를 비교했다. 이름이 일치하는 75곳 중 확약이 만기 하루 전에 끝나는 187억 원을 제외했다. 지급 시험에는 나머지 2.275941조 원의 일부만 적용했다. 실제 이행액은 종목별 계약 확인이 필요하다.'],
      [link(kis,'한국신용평가'),'한국투자증권 2026년 12월 18일 평가, 2~3쪽과 7~10쪽. 발행어음 운용·조달 특성, 부동산금융, 기업대출과 비매칭 차입, 유동성 지표를 대조했다.'],
      ['<a href="?view=daily-outflow#rate-response">발행어음 수신 집계</a>','2026년 당사 집계의 순감소 112일 중 하루 최대 2.3751조 원을 9월 말 장부에 가상 적용했다. 수시물만의 인출액이나 장중 최대 지급액이 아니며 다른 충격이 실제 같은 날 발생했다는 뜻도 아니다.']
    ])}
    <p class="alm-caption">주요 한계 · 실제 원화 지급 시각별 장부, 미담보 잔액, 은행 한도 기사용분, 확약 발동 조건은 공개자료로 확정할 수 없다. 기간별 차액으로 부도 확률이나 생존 일수를 계산하지 않는다.</p>
    <div class="alm-actions">${jump(1,'해외 사례별 원문')}${jump(3,'지급 시험 다시 보기')}<a class="btn" href="#pension-risk">리스크점검 목록</a></div>`);
}

export function renderDealerRisk(){
  return `<div class="rr-page alm-report" id="dealer-risk-report">
    <header class="rr-hero"><div class="rr-hero-eyebrow">리스크점검 · 전사 유동성과 자본</div>
      <div class="alm-title"><h1>${title}</h1>${reviewStatus}</div>${riskByline('dealer-risk')}
      <p>증권사 19곳이 독립 영업을 잃은 과정과 위기를 넘긴 3곳을 비교한다. 한국투자증권의 2026년 9월 말 별도 장부에는 가상 충격을 적용해 결제 시각까지 필요한 원화를 계산한다.</p>
    </header>
    ${reportNavigation(steps)}${pathways()}${dealerReview()}${balance()}
    ${panel(3,'ks-test','결제 전에 얼마를 현금화해야 할까?',stressView())}
    ${implications()}${sources()}
  </div>`;
}

export function bindDealerRisk(){
  const root=document.getElementById('dealer-risk-report');
  const nav=bindReportNavigation(root);
  for(const el of root.querySelectorAll('[data-rr-panel]')){
    el.querySelector('h2').addEventListener('ima:show-report-view',()=>nav.syncView(Number(el.dataset.rrPanel)));
  }
  for(const btn of root.querySelectorAll('[data-ks-step]'))btn.addEventListener('click',()=>nav.syncView(Number(btn.dataset.ksStep)));
  bindDealerReview(root,nav);
  bindStressView(root);
  return nav.cleanup;
}

export function almCrisisSummary(){
  return `<section class="panel rr-section ks-section" data-rr-panel="5" aria-labelledby="alm-crisis">
    <div class="alm-topic">당사 원화 지급 시험 · 검토중</div>
    <h2 id="alm-crisis">1년물로 어떤 자금을 대체해야 첫날 부담이 줄어들까?</h2>
    <p>대형 인수금융 회수가 늦어지면서 수신이 이탈하고, 기관의 단기자금 공급도 줄어드는 상황을 가정했다. 당사가 보유한 CP·전단채 12.27조 원도 같은 시장에서 팔기 어려워질 수 있다.</p>
    <div class="alm-stress">
      <div><span>첫날 현금 수요</span><strong>${amount(first.need)}</strong><small>가상 복합 충격</small></div>
      <div><span>현금성자산 외 필요액</span><strong>${amount(first.additional)}</strong><small>현금성자산 전액 가용 가정</small></div>
      <div><span>필요 채권 순현금화율</span><strong>${percent(first.threshold)}</strong><small>추가 차입이 없는 경우</small></div>
    </div>
    <p>2026년 9월 말 별도 기준으로 발행어음 하루 순감소 2.3751조 원, 익일 전단채 50% 미차환, 콜머니 25% 축소, 파생담보 대비 10% 추가 현금 요구를 가정했다. 국채·지방채·특수채 9.24조 원의 30%가 결제 전에 원화로 들어오면 약 701억 원이 모자라고, 40%면 약 8,538억 원이 남는다.</p>
    <p class="alm-caption">선택한 항목으로 시험한 조건부 결과다. 실제 자금 부족이나 부도 가능성을 뜻하지 않는다. 한국신용평가는 당사 유동성 대응능력을 양호하게 평가했다.</p>
    <div class="alm-actions"><a class="btn primary" href="#dealer-risk">증권사 위기 사례와 당사 시나리오</a><a class="btn" href="?view=ks-test#dealer-risk">가정 바꿔 보기</a><a class="btn" href="?view=alm-cases#dealer-risk">역사적 사례 22곳</a></div>
    <h3>1조 원을 1년물로 미리 전환하는 경우</h3>
    <p>중도해지가 없다면 위 가정에서 콜머니를 바꿀 때 첫날 부담은 2,500억 원, 익일 만기 전단채를 바꿀 때는 5,000억 원 줄어든다. 만기가 남은 6개월물을 바꾸면 첫날 감소액은 0원이다.</p>
    <p><b>FTP와 성과평가</b> · 내부적으로 유동성 비용을 부과한 뒤 결제 전 가용액이 늘고 최대 부족액이 줄었는지 확인한다. 수신 이탈과 함께 확약 이행, 파생거래 담보 요구가 만든 자금 수요도 부서별로 나눠 본다.</p>
    <div class="alm-actions"><button type="button" class="btn" data-ac-jump="alm-mix">조달만기 비교</button><button type="button" class="btn" data-ac-jump="alm-reverse">역스트레스 시험</button></div>
    </section>`;
}

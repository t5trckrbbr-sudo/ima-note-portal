import {dealerCases} from './note-alm-cases-data.js';

const kinds = {
  cash: '현금 부족',
  mixed: '복합 원인·선제 매각',
  other: '자본·영업·결제 제약',
  survived: '생존 비교군'
};
const byId = new Map(dealerCases.map(c=>[c.id,c]));
const counts = Object.fromEntries(Object.keys(kinds).map(k=>[k,dealerCases.filter(c=>c.kind===k).length]));
const failed = dealerCases.filter(c=>c.kind!=='survived');
const withoutSales = failed.filter(c=>!['bear','mer','cs'].includes(c.id));
const fcic = page=>['미국 금융위기조사위(FCIC) '+page+'쪽','https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf#page='+(page+29)];
const link = ([label,url])=>`<a href="${url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const cite = id=>byId.get(id).sources.map(link).join(' · ');
const count = n=>n.toLocaleString('ko-KR');
const tag = kind=>`<span class="ac-tag ac-${kind}">${kinds[kind]}</span>`;

// Liquidity pools in USD 100m. Different observation windows; not a loss or capital measure.
export const pools = [
  {id:'bear',period:'3월 12~13일',start:124,end:20,action:'고객 자산이 빠져나가고 RP 차환이 막혔다. 연준 긴급대출 후 JP모건이 인수했다.'},
  {id:'leh',period:'9월 8일이 속한 주',start:415,end:14,action:'청산은행의 추가 담보 요구가 겹쳤다. 매각이 무산돼 지주사가 파산보호를 신청했다.'},
  {id:'ms',period:'9월 12일부터 약 1주',start:1300,end:550,action:'연준 창구를 이용하고 은행지주로 전환했다. 미쓰비시UFJ가 90억 달러를 투자했다.'},
  {id:'gs',period:'9월 12~18일',start:1200,end:570,action:'연준 지원과 은행지주 전환에 이어 버크셔해서웨이에서 50억 달러를 유치했다.'}
];

function overview(){
  return `<figure class="alm-example ac-overview">
    <figcaption><b>독립 영업을 잃은 ${failed.length}곳의 마지막 고비</b><span>1990~2023년 · 7개 시장</span></figcaption>
    <div class="ac-share" aria-hidden="true">${['cash','mixed','other'].map(k=>`<i class="ac-${k}" style="flex:${counts[k]}"></i>`).join('')}</div>
    <dl>${Object.entries({
      cash:'결제할 돈이 부족했거나 긴급 지원 없이는 지급이 어려웠다.',
      mixed:'조달난과 다른 문제가 겹쳤거나 지급이 막히기 전에 매각했다.',
      other:'자본 손실, 영업 제한, 결제 서비스 중단이 더 직접적이었다.'
    }).map(([k,v])=>`<div class="ac-${k}"><dt><b>${counts[k]}곳</b> ${kinds[k]}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="alm-take">법적 절차 전에 매각을 결정한 베어스턴스·메릴린치·크레디트스위스를 빼면, 현금 부족이 직접 확인되는 곳은 <b>${withoutSales.length}곳 중 ${withoutSales.filter(c=>c.kind==='cash').length}곳</b>이다.</p>
    <p class="alm-caption">파산·영업 중단·위기 중 매각의 경로를 확인할 수 있는 사례를 선별해 분류했다. 업계 전체의 파산 원인 비율은 이 표본으로 추정할 수 없다. 생존 비교군 ${counts.survived}곳은 집계에서 제외했다.</p>
  </figure>`;
}

function comparison(){
  return `<h3>2008년 미국 5대 IB 중 두 곳은 어떻게 독립성을 지켰나?</h3>
    <p>모건스탠리와 골드만삭스도 리먼 파산 전후 가용 유동성이 절반 넘게 줄었다. 두 회사는 연준에서 자금을 조달해 급한 결제를 넘기고, 은행지주 전환과 외부 투자 유치로 자금과 자본을 보강했다.</p>
    <figure class="ac-comparison">
      <figcaption><b>가용 유동성 변화와 위기 대응</b><span>단위 억 달러 · 막대는 각 회사의 시작액 대비 잔액</span></figcaption>
      ${pools.map(({id,period,start,end,action})=>{
        const c=byId.get(id), remaining=100*end/start;
        return `<div class="ac-row ac-${c.kind}">
          <div><b>${c.firm}</b><small>${period}</small></div>
          <div class="ac-indicator"><div><b>${count(start)} → ${count(end)}</b><strong>${remaining.toFixed(1)}% 남음</strong></div>
            <span aria-hidden="true"><i style="width:${remaining}%"></i></span></div>
          <div>${action}</div>
        </div>`;
      }).join('')}
      <p class="alm-caption">리먼 수치는 회사가 SEC에 보고한 값이다. 회사별 측정 기간과 지원 시점이 달라 감소율만으로 위험 순위를 매길 수 없다. <br>${link(byId.get('bear').sources.find(([label])=>label.includes('SEC')))} · ${link(byId.get('leh').sources[0])} · ${link(fcic(362))} · ${link(fcic(363))}</p>
    </figure>
    <p><b>메릴린치는 인수자를 먼저 찾았다.</b> 2008년 6월 연준의 한 스트레스 시나리오에서 메릴린치와 리먼은 모두 필요 유동성의 <b>78%</b>만 확보할 수 있었다. 그해 9월 메릴린치는 리먼 파산을 앞두고 뱅크오브아메리카와 매각에 합의했다. 78%는 위 막대의 실제 잔액 비율과 산식이 다르다.</p>
    <p class="alm-caption">${link(fcic(298))} · ${link(fcic(335))} · ${link(byId.get('ms').sources[1])}</p>
    <p><b>자본이 사라졌다면 대응 수단도 달라진다.</b> 2012년 나이트캐피털은 45분간 쌓인 오주문을 정리하면서 4억 6,000만 달러 넘게 잃었다. 전환우선주 발행으로 4억 달러를 유치해 당장의 파산을 피했다. 이듬해에는 GETCO와 합쳤다. 차입으로 현금을 늘려도 훼손된 자기자본은 회복되지 않는다.</p>
    <p class="alm-caption">${cite('knight')}</p>`;
}

function paths(){
  const examples=[
    ['동서증권','한국 · 1997','고려증권 부도 이후 은행에서 빌린 콜자금을 연장하기 어려워졌다. 고객 예탁자산도 연일 200억 원 이상 빠져나갔다. 동서증권은 영업중지를 요청했다.','시장 전체가 경색될 때와 당사 고객만 떠날 때를 별도로 시험한다. 당시 예탁자산 이탈액을 발행어음 인출률로 옮겨 쓰지 않는다.',byId.get('dong').sources[0]],
    ['페레그린','홍콩 · 1998','매일 12개월 현금흐름을 전망하고 만기도 분산했다. 그러나 채권을 장부가 근처에서 팔지 못했다. 채권 계열사의 잔여 재고 7억 달러 중 60%는 3개월 넘게 묶여 있었다.','기업금융자산과 펀드의 매각 할인율뿐 아니라 실제 현금이 도착할 날짜를 확인한다.',byId.get('pere').sources[1]],
    ['MF글로벌','미국 · 2011','국채 만기까지 자금을 빌린 RP 거래에서도 증거금이 늘었다. 10월 24일부터 31일까지 예치담보를 뺀 추가 필요액은 약 807만 달러에서 3억 961만 달러로 뛰었다.','원금 만기표에 담보 보강과 증거금 납부 시각을 더한다. 추가 필요액은 시점별 잔액이므로 일별로 더하지 않는다.',byId.get('mf').sources[1]],
    ['크레디트스위스','스위스 · 2023','3월 15일까지 유동성 규제를 충족했다. 이틀 뒤에는 외환시장 접근을 잃었다. 스위스 감독당국은 중앙은행의 추가 지원이 없었다면 17일 정오에 지급이 막혔을 것으로 봤다.','외화국채는 매각·담보조달과 환전을 마치고 원화 결제 마감 전에 입금되는 금액만 당일 재원으로 인정할지 검증한다.',byId.get('cs').sources[0]]
  ];
  return `<h3>자금이 막힌 경로에 따라 당사가 확인할 내용도 달라진다</h3>
    <div class="ac-paths">${examples.map(([firm,when,history,lesson,source])=>`<div>
      <div><b>${firm}</b><small>${when}</small></div>
      <div><b>당시 상황</b> ${history} <small>${link(source)}${firm==='크레디트스위스'?' · '+link(byId.get('cs').sources[1]):''}</small>
      <p><b>발행어음 ALM</b> ${lesson}</p></div>
    </div>`).join('')}</div>`;
}

const normalize = text=>text.toLowerCase().replace(/[\s·.-]/g,'');
export function findDealerCases(query='',kind='all'){
  const term=normalize(query);
  return dealerCases.filter(c=>(kind==='all'||kind===c.kind) &&
    normalize([c.firm,c.alias,c.market,c.date,c.trigger,c.path,c.result].join(' ')).includes(term));
}

function library(){
  return `<details class="ac-library" id="alm-case-library">
    <summary>기관별 위기 경로와 원문 찾기 · ${dealerCases.length}곳</summary>
    <div class="ac-search">
      <label for="alm-case-query">사례 검색</label>
      <input type="search" id="alm-case-query" placeholder="기관명, 국가, 연도, 증거금 등" autocomplete="off">
      <button class="btn" type="button" data-ac-clear>초기화</button>
    </div>
    <div class="ac-filters" role="group" aria-label="위기 유형">
      <button type="button" data-ac-kind="all" aria-pressed="true">전체 ${dealerCases.length}</button>
      ${Object.entries(kinds).map(([k,label])=>`<button type="button" data-ac-kind="${k}" aria-pressed="false">${label} ${counts[k]}</button>`).join('')}
    </div>
    <p class="alm-caption" role="status" id="alm-case-count">${dealerCases.length}건 · 날짜는 위기 발생 시점 기준</p>
    ${dealerCases.map(c=>`<details class="ac-entry" data-ac-id="${c.id}">
      <summary><span>${c.date} · ${c.market}</span><b>${c.firm}</b>${tag(c.kind)}</summary>
      <dl><div><dt>발단</dt><dd>${c.trigger}</dd></div>
        <div><dt>전파 경로</dt><dd>${c.path}</dd></div>
        <div><dt>결말</dt><dd>${c.result}</dd></div>
        <div><dt>근거</dt><dd>${cite(c.id)}</dd></div></dl>
    </details>`).join('')}
  </details>`;
}

export function dealerReview(){
  return `<section class="panel rr-section ac-report" data-rr-panel="5" aria-labelledby="alm-cases">
    <div class="alm-topic">글로벌 증권사·IB 사례 · 검토중</div>
    <h2 id="alm-cases">증권사는 왜 무너졌고, 살아남은 회사는 무엇이 달랐나?</h2>
    <p><b>위기 ${failed.length}곳 중 ${counts.cash}곳은 지급할 현금이 부족했다.</b> 위기가 시작된 이유는 달랐다. 자산 손실이나 회계 부실로 신뢰가 흔들리면 고객이 돈을 빼고 대주는 차환을 거절한다. 이때 자산까지 팔리지 않으면 결제할 돈을 구할 시간이 급격히 줄어든다.</p>
    ${overview()}
    <div class="alm-actions"><button type="button" class="btn" data-ac-open aria-controls="alm-case-library">22개사 사례·원문 검색</button></div>
    ${comparison()}
    ${paths()}
    <aside class="alm-note ac-decision">
      <h3>1년물에 이자를 더 주면 어느 날의 자금 부족이 줄어들까?</h3>
      <p>3개월물을 1년물로 바꾸면 당장 갚을 원금은 줄어든다. 담보 요구와 PF 매입확약은 그 전에 발생할 수 있고, 나중에 만기가 한꺼번에 돌아올 수도 있다. 만기를 늘려 확보한 시간 안에 어떤 자산을 얼마에 현금화할 수 있는지가 관건이다.</p>
      <p><b>국내 발행어음에 적용할 때</b> · 미국 IB가 이용한 연준 창구나 위기 중 증자를 기본 재원으로 가정하지 않는다. 당사가 실제로 쓸 수 있는 차입 약정의 중단 조건과 담보 여력, 입금 시각을 먼저 확인한다.</p>
      <p><b>검토 방법</b> · 같은 조달총액에서 1년물 확대, 만기 분산, 현금 추가 보유를 비교한다. 현금을 늘리면 그만큼 운용자산을 줄이고 포기한 수익도 비용에 넣는다. 시장 전체가 경색되는 경우와 당사만 차환을 거절당하는 경우를 나눠 시험한다.</p>
      <p>법인·통화별로 <b>시작 가용현금 + 결제 시각까지의 누적 유입 − 누적 지급</b>을 계산한다. 같은 자산을 매각 대금과 담보대출에 중복 반영하지 않는다. 장중과 7·30·90·180일 최대 부족액을 확인한 뒤, 지급과 자본 기준을 충족하는 안들의 총비용을 비교한다.</p>
      <p><b>FTP와 성과평가</b> · 내부적으로 유동성 비용을 부과해도 회사의 현금은 늘지 않는다. 그 결과로 조달만기가 분산됐는지, 결제 전에 확보할 수 있는 금액이 늘었는지, 최대 부족액이 줄었는지를 확인한다. 적정 1년물 비중은 검토중이다.</p>
      <div class="alm-actions"><button type="button" class="btn" data-ac-jump="alm-mix">조달만기 비교</button><button type="button" class="btn" data-ac-jump="alm-reverse">역스트레스 시험</button></div>
    </aside>
    ${library()}
  </section>`;
}

export function bindDealerReview(root,nav){
  const area=root.querySelector('.ac-report');
  const library=area.querySelector('#alm-case-library');
  const field=area.querySelector('#alm-case-query');
  const buttons=[...area.querySelectorAll('[data-ac-kind]')];
  const entries=[...area.querySelectorAll('[data-ac-id]')];
  const status=area.querySelector('#alm-case-count');
  let active='all';
  function refresh(){
    const matches=new Set(findDealerCases(field.value,active).map(c=>c.id));
    for(const entry of entries) entry.hidden=!matches.has(entry.dataset.acId);
    for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.acKind===active));
    status.textContent=matches.size ? matches.size+'건 · 날짜는 위기 발생 시점 기준' : '일치하는 사례가 없습니다. 검색어나 유형을 바꿔 보세요.';
  }
  field.addEventListener('input',refresh);
  for(const button of buttons) button.addEventListener('click',()=>{
    active=button.dataset.acKind;
    refresh();
  });
  area.querySelector('[data-ac-clear]').addEventListener('click',()=>{
    active='all';
    field.value='';
    for(const entry of entries) entry.open=false;
    refresh();
    field.focus();
  });
  area.querySelector('[data-ac-open]').addEventListener('click',()=>{
    library.open=true;
    field.focus({preventScroll:true});
    window.scrollBy({top:library.getBoundingClientRect().top-nav.inset(),behavior:'instant'});
  });
  for(const button of area.querySelectorAll('[data-ac-jump]')){
    const target=root.querySelector('#'+button.dataset.acJump);
    if(!target){button.hidden=true;continue;}
    button.addEventListener('click',()=>{
      nav.syncView(Number(target.closest('[data-rr-panel]').dataset.rrPanel));
      target.tabIndex=-1;
      target.focus({preventScroll:true});
    });
  }
}

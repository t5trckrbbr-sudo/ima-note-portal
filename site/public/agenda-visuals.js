// Diagrams summarise the original 2025 argument. Only the funding graphic uses amounts.
import {slides} from './risk-agenda-data.js';

const scene=[
  `<circle cx="78" cy="47" r="36" fill="#1667b4"/><path d="M46 33l12-6 6 3 9-5 5 5-3 7-7 1-2 8-10-3-4 5-8-4zm23 17 12 2 6 7-10 13-3 9-5-7-3-10-6-5zM96 18l9 9 8 15-10 5-5-7-5 2-9-6 2-10z" fill="#68d2c1"/>
   <g stroke="#b9ecf2" fill="none" opacity=".6"><ellipse cx="78" cy="47" rx="17" ry="36"/><ellipse cx="78" cy="47" rx="36" ry="15"/><path d="M42 47h72M78 11v72"/></g>
   <ellipse transform="rotate(-21 78 47)" cx="78" cy="47" rx="61" ry="15" stroke="#11365c" stroke-width="2" fill="none"/><circle cx="27" cy="72" r="5" fill="#fb9339"/><circle cx="125" cy="22" r="4" fill="#fb9339"/>`,
  `<path d="M18 80h122" stroke="#1c537e" stroke-width="2"/><path fill="#95c7ef" d="M29 80V34h21v46zm27 0V19h24v61z"/><path fill="#1c67af" d="M50 34l8 6v40h-8zm30-15 11 8v53H80z"/>
   <path stroke="#fff" stroke-width="4" stroke-dasharray="4 5" d="M36 41v35m8-35v35M64 26v48m9-48v48"/>
   <path d="M16 56c39 0 73-1 106-39" fill="none" stroke="#ee812e" stroke-width="4"/><path fill="#ee812e" d="M111 14l19-5-5 19z"/>
   <path fill="#11365c" d="M88 78V51l23-13 23 13v27z"/><path fill="#3eb3a7" d="M88 51l23 13 23-13v27l-23 10-23-10z"/><path fill="#95e4db" d="M88 51l23-13 23 13-23 13z"/><path fill="#0e817e" d="M111 64l23-13v27l-23 10z"/><path d="M100 51l11-6 11 6-11 6z" fill="#176498"/>`,
  `<g fill="#12559a"><path d="M24 79h109v5H24zm7-8h95v6H31zm-1-34h96v5H30z"/><path d="M26 35l52-25 52 25z" fill="#173d67"/></g>
   <path fill="#75b9e7" d="M36 44h11v25H36zm20 0h11v25H56zm20 0h11v25H76zm20 0h11v25H96zm19 0h8v25h-8z"/><path d="M41 44v25m20-25v25m20-25v25m20-25v25m18-25v25" stroke="#1977c0" stroke-width="3"/>
   <circle cx="78" cy="26" r="5" fill="#fdb76e"/><circle cx="116" cy="67" r="21" fill="#078277"/><circle cx="116" cy="67" r="16" stroke="#a3e6dc" fill="none"/><path d="M106 60l5 14 5-14 5 14 5-14m-21 6h22" stroke="#f7fffd" stroke-width="2.4" fill="none"/>`,
  `<path d="M22 71a56 56 0 0 1 112 0" stroke="#d7e6f1" stroke-width="12" fill="none"/>
   <path d="M22 71a56 56 0 0 1 70-54" stroke="#12877f" stroke-width="12" fill="none"/>
   <path d="M95 18a56 56 0 0 1 28 20" stroke="#ffb24f" stroke-width="12" fill="none"/>
   <path d="M125 41a56 56 0 0 1 9 30" stroke="#e36046" stroke-width="12" fill="none"/>
   <path d="M35 71h7m-1-21 6 4m7-19 4 6m20-12v7m24-1-4 6m17 9-6 4m12 17h-7" stroke="#497594" stroke-width="2.7"/><path fill="#143f69" d="M72 66l40-32-28 42z"/><circle cx="78" cy="71" r="10" fill="#12385e"/><circle cx="78" cy="71" r="4" fill="white"/>`
];
const art=i=>`<svg viewBox="0 0 156 96" aria-hidden="true" class="ag-scene"><ellipse cx="78" cy="84" rx="55" ry="5" fill="#0d488d" opacity=".08"/>${scene[i]}</svg>`;

export function overviewGraphic(){
  const steps=[
    ['세계 질서 재편','미·중 기술 경쟁이 공급망을 바꾸고 AI 투자를 늘린다.',1],
    ['국내 자금 이동','정부와 가계의 자금이 자본시장을 거쳐 핵심 산업으로 향한다.',2],
    ['증권업의 기회','수신과 수수료 기회가 늘지만 우량 자산을 둘러싼 경쟁도 커진다.',3],
    ['속도 조절','같은 테마와 만기에 투자가 몰릴 때를 대비해 대응 순서를 정한다.',5]
  ];
  return `<p class="ag-thesis">자금이 몰리는 곳에 <b>수익 기회</b>와 <b>집중 위험</b>이 함께 생긴다.</p>
    <div class="ag-route" role="group" aria-label="핵심 논지에서 관련 장으로 이동">${steps.map(([name,body,idx],i)=>`
    <button type="button" data-ag-goto="${idx}" aria-label="${name} · ${body} 관련 장 보기">
      ${art(i)}<strong>${name}</strong><span>${body}</span></button>`).join('')}</div>
    <small class="ag-guide">그림을 누르면 해당 장으로 이동합니다.</small>`;
}

export function supplyChain(){
  const stages=[
    ['세계화','비용과 효율에 따라 국가 간 분업이 확대된다.'],
    ['미·중 무역 갈등','미국이 중국 의존도를 낮추면서 공급망이 나뉜다.'],
    ['생산기지 재편','관세와 투자 유인책으로 핵심 생산시설의 자국 이전을 추진한다.']
  ];
  const nodes=[[26,35],[62,17],[51,75],[118,16],[151,49],[106,76]];
  const edges=[[[0,1],[0,2],[0,4],[1,5],[1,3],[1,2],[2,4],[2,3],[2,5],[3,4],[4,5],[3,5]],
    [[0,1],[1,2],[0,2],[3,4],[4,5],[5,3]],[[0,1],[0,2],[0,3],[0,4],[0,5]]];
  return `<figure class="ag-net"><figcaption>공급망을 결정하는 기준이 어떻게 달라졌나</figcaption>
    <ol>${stages.map(([title,copy],i)=>{
      const points=i===2?[[89,46],[89,9],[136,32],[118,78],[60,78],[42,32]]:nodes;
      return `<li><svg viewBox="0 0 178 94" aria-hidden="true">
        ${i===1?'<path d="M89 6V88" stroke="#c17c42" stroke-width="2" stroke-dasharray="4 4"/>':''}
        ${edges[i].map(([a,b])=>`<path d="M${points[a]}L${points[b]}" stroke="${i===2?'#178e86':'#699cc6'}" stroke-width="2"/>`).join('')}
        ${points.map(([x,y],j)=>`<circle cx="${x}" cy="${y}" r="${i===2&&!j?13:8}" stroke="#fff" stroke-width="2" fill="${i===2&&!j?'#dc6c24':i===1&&j>2?'#008678':'#1966b1'}"/>`).join('')}
      </svg><b>${title}</b><p>${copy}</p></li>`;
    }).join('')}</ol><small>2025년 원문 해석 · 점은 생산 거점, 선은 공급 관계를 나타내며 실제 거래 규모와 무관합니다.</small></figure>
    <p class="ag-take">AI 기술 경쟁까지 겹치면서 한국도 반도체와 전력 인프라에 자금을 어떻게 배분할지가 중요해졌다.</p>`;
}

export function domesticFlow(){
  const stage=(name,sub)=>`<div><b>${name}</b><span>${sub}</span></div>`;
  const junction=`<svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 28C52 28 38 60 100 60" stroke="#277dcb"/><path d="M0 92C52 92 38 60 100 60" stroke="#069183"/></svg>`;
  return `<figure class="ag-river"><figcaption>원문이 제시한 두 가지 자금 유입 경로</figcaption>
   <div class="ag-river-flow"><div>${stage('가계자산','부동산에서 금융투자로')}${stage('정부 재정','국민성장펀드 등 정책자금')}</div>
    ${junction}${stage('자본시장','투자 자금 공급')}<svg viewBox="0 0 82 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60H82" stroke="#0f7f88"/></svg>
    ${stage('핵심 산업','AI · 반도체 · 인프라')}</div></figure>
   <h3>자금 이동의 배경이 된 세 지표</h3>`;
}

// Each obligation total is the rounded figure in the source slide, not a sum of rounded company amounts.
const eok=value=>Number(value.replaceAll(',',''));
const trillions=value=>(eok(value)/10000).toFixed(2);
export function fundingGraphic(){
  const rows=slides[4].table.slice(2), total=rows.at(-1);
  return `<figure class="ag-funding">
    <figcaption>7개사 예상 수신 중 모험자본 보유의무는 얼마일까?</figcaption>
    <small>2025년 원문 가정 · 수신 규모를 고정하고 의무비율만 바꿔 비교합니다.</small>
    <div class="ag-assume"><div>예상 수신 <b>${trillions(total[3])}조 원</b></div>
      <div class="ag-rates" role="group" aria-label="모험자본 의무비율">${slides[4].table[1].slice(4).map((r,i)=>`<button type="button" data-ag-rate="${i}" aria-pressed="${i===0}">${r}</button>`).join('')}</div>
    </div>
    <div class="ag-split" aria-hidden="true"><i></i></div>
    <div class="ag-readout" aria-live="polite" aria-atomic="true">${obligation(0)}</div>
    <small>원문 표의 반올림 합계를 사용했습니다. 현재 잔액과 적용 의무비율은 별도로 확인해야 합니다.</small></figure>`;
}
function obligation(i){
  const amount=slides[4].table.at(-1)[4+i];
  return `<span>의무비율 ${slides[4].table[1][4+i]} 적용</span> <strong>${trillions(amount)}조 원</strong> <span>(${amount}억 원)</span>`;
}

export function cycleGraphic(){
  return `<figure class="ag-cycle">
    <figcaption>운용손익이 꺾이기 전, 언제 속도를 늦출까?</figcaption>
    <small>원문 시나리오를 그린 개념도 · 실제 손익 추이나 예측치가 아닙니다.</small>
    <div class="ag-plot">
      <div class="ag-stage"><b>자산 확대</b><b>수익성 정체</b><b>가격 충격</b></div>
      <svg viewBox="0 0 720 140" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="ag-fill" x2="0" y2="1"><stop stop-color="#2c8ccf" stop-opacity=".26"/><stop offset="1" stop-color="#339dcd" stop-opacity=".02"/></linearGradient></defs>
        <path d="M240 0V140M480 0V140" stroke="#a2bad1" stroke-dasharray="4 4"/>
        <path d="M0 125C120 110 143 35 240 22S392 20 480 20V140H0Z" fill="url(#ag-fill)"/>
        <path d="M0 125C120 110 143 35 240 22S392 20 480 20" stroke="#1966bf"/>
        <path d="M480 20C540 21 530 99 600 109S679 104 720 128" stroke="#ce532a"/>
      </svg>
      <span>시간 경과</span>
    </div>
    <ol>${[['성장','IMA로 운용자산이 늘면서 자기자본이익률(ROE)이 오른다.'],['점검','자금이 몰려 운용수익률이 낮아지면 만기와 투자처를 다시 점검한다.'],['대응','AI·모험자본에 쏠린 자산의 가격이 급락하면 손실이 커질 수 있다.']].map(([head,body])=>`<li><b>${head}</b> ${body}</li>`).join('')}</ol>
    </figure>`;
}

export function responseMap(){
  const actions=[
    ['테마 집중','다른 기업이 같은 위험에 노출됐나?','<circle cx="17" cy="21" r="12"/><circle cx="31" cy="21" r="12"/><circle cx="24" cy="33" r="12"/>'],
    ['만기 분산','한 시기에 상환이 몰리나?','<rect x="5" y="9" width="38" height="33" rx="5"/><path d="M5 20h38M15 5v9m18-9v9M14 28h4m6 0h4m6 0h1M14 35h4m6 0h4"/>'],
    ['위기 징후','어떤 사건이 손실로 이어지나?','<circle cx="24" cy="24" r="20"/><path d="M4 24h10l5-11 8 22 5-11h12"/>'],
    ['의사결정','누가 언제 자산 축소를 결정하나?','<path d="M24 14v10M9 33v-9h30v9"/><rect x="17" y="3" width="14" height="11" rx="2"/><rect x="2" y="33" width="14" height="11" rx="2"/><rect x="32" y="33" width="14" height="11" rx="2"/>']
  ];
  return `<p>운용자산이 커질 때 확인할 네 가지 질문입니다. 각 항목을 선택하면 대응 방안으로 이동합니다.</p>
   <div class="ag-actions">${actions.map(([head,body,icon],i)=>`<button type="button" data-ag-goto="${6+i}"><svg aria-hidden="true" viewBox="0 0 48 48">${icon}</svg><span><b>${head}</b>${body}</span></button>`).join('')}</div>`;
}

export function bindVisuals(root,nav){
  const onClick=event=>{
    const jump=event.target.closest('[data-ag-goto]');
    if(jump){
      const idx=Number(jump.dataset.agGoto);
      nav.syncView(idx);
      root.querySelector(`[data-rr-panel="${idx}"] h2`).focus({preventScroll:true});
      return;
    }
    const button=event.target.closest('[data-ag-rate]');
    if(!button)return;
    const idx=Number(button.dataset.agRate);
    const block=button.closest('.ag-funding');
    block.querySelectorAll('[data-ag-rate]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    block.querySelector('.ag-split i').style.width=slides[4].table[1][4+idx];
    block.querySelector('.ag-readout').innerHTML=obligation(idx);
  };
  root.addEventListener('click',onClick);
  return ()=>root.removeEventListener('click',onClick);
}

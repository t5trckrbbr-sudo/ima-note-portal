import {sourceRows} from './agenda-source.js';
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
  const s=sourceRows(1);
  return `<p class="ag-thesis">${s[3][0]}</p>
    <div class="ag-route" role="group" aria-label="핵심 논지에서 관련 장으로 이동">${[1,2,3,5].map((idx,i)=>{
      const start=6+i*5;
      return `<button type="button" data-ag-goto="${idx}">
        ${art(i)}<strong>${s[start][0]}　${s[start+1][0]}</strong><span>${s[start+2][0]}</span></button>`;
    }).join('')}</div>
    <small class="ag-guide">그림을 누르면 해당 장으로 이동합니다.</small>`;
}

// Adapt the CC0 circular markers and spiral to the PPT's two distinct branches.
// Only the 合2 path passes through the AI label. No edge connects 合1 to 合2.
export function dialecticGraphic(){
  const s=sourceRows(2);
  const keys=['thesis','counter','first','second'];
  const entries=keys.map((key,i)=>{
    const [label,...lines]=s[2+i];
    return `<div class="ag-order-entry ${key}"><dt>${label}</dt><dd>${lines.join('<br>')}</dd></div>`;
  }).join('');
  return `<figure class="ag-order">
    <div class="ag-order-grid">
      <div class="ag-orbit" role="img" aria-label="正에서 反으로, 反에서 合1과 合2로 갈라집니다. 合2로 가는 경로에 ${s[6][0]}이 있습니다.">
        <svg viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="ag-conflict"><stop stop-color="#2168ae"/><stop offset="1" stop-color="#ce4256"/></linearGradient>
            <linearGradient id="ag-transition" x2="1" y2="1"><stop stop-color="#6652ab"/><stop offset="1" stop-color="#ce4256"/></linearGradient>
            <linearGradient id="ag-revolution" x2="0" y2="1"><stop stop-color="#d97014"/><stop offset=".51" stop-color="#058477"/><stop offset="1" stop-color="#ce4256"/></linearGradient>
            <g id="ag-orbits" fill="none">
              <path stroke="url(#ag-conflict)" d="M0 190C64 237 176 237 240 190"/>
              <path stroke="url(#ag-transition)" d="M240 190C131 179 109 11 0 0"/>
              <path stroke="url(#ag-revolution)" d="M240 190C271 145 271 45 240 0"/>
            </g>
          </defs>
          <use href="#ag-orbits" stroke-width="28" opacity=".1"/>
          <use href="#ag-orbits" stroke-width="14"/>
          <g fill="none" stroke="white" stroke-linecap="round" stroke-width="3">
            <path transform="translate(153 223) rotate(-8)" d="M-7 -5L-1 0L-7 5M2 -5L8 0L2 5"/>
            <path transform="translate(84 49) rotate(-133)" d="M-7 -5L-1 0L-7 5M2 -5L8 0L2 5"/>
            <path transform="translate(259 52) rotate(-101)" d="M-7 -5L-1 0L-7 5M2 -5L8 0L2 5"/>
          </g>
        </svg>
        ${keys.map((key,i)=>`<b class="${key}">${s[2+i][0].slice(1).split(' ')[0]}</b>`).join('')}
        <span>${s[6][0]}</span>
      </div>
      <dl>${entries}</dl>
    </div>
    <figcaption>도식 참고 · <a href="https://commons.wikimedia.org/wiki/File:Thesis-Antithesis-Synthesis.jpg" target="_blank" rel="noopener">Eden Aviv</a> · <a href="https://commons.wikimedia.org/wiki/File:Dialettica_hegeliana.png" target="_blank" rel="noopener">Limonc</a> (CC0) · PPT 3쪽에 맞춰 재구성</figcaption>
  </figure>`;
}

export function domesticFlow(){
  const stage=(name,sub)=>`<div><b>${name}</b><span>${sub}</span></div>`;
  const junction=`<svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 28C52 28 38 60 100 60" stroke="#277dcb"/><path d="M0 92C52 92 38 60 100 60" stroke="#069183"/></svg>`;
  return `<figure class="ag-river"><figcaption>자금 이동 경로 · 보조 도식</figcaption>
   <div class="ag-river-flow"><div>${stage('가계자산','부동산에서 자본시장으로')}${stage('정부 재정','국민성장 펀드')}</div>
    ${junction}${stage('자본시장','')}<svg viewBox="0 0 82 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60H82" stroke="#0f7f88"/></svg>
    ${stage('AI 등 핵심 산업','')}</div></figure>
   `;
}

// Each obligation total is the rounded figure in the source slide, not a sum of rounded company amounts.
const eok=value=>Number(value.replaceAll(',',''));
const trillions=value=>(eok(value)/10000).toFixed(2);
export function fundingGraphic(){
  const rows=slides[4].table.slice(2), total=rows.at(-1);
  return `<figure class="ag-funding">
    <figcaption>모험자본 보유의무 · 비율별 비교</figcaption>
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
  const s=sourceRows(5);
  const label=i=>s[i].join('<br>');
  return `<figure class="ag-cycle">
    <figcaption>${label(3)} · ${label(5)}</figcaption>
    <small>원문 시나리오를 그린 개념도 · 실제 손익 추이나 예측치가 아닙니다.</small>
    <div class="ag-plot">
      <div class="ag-stage">${[6,7,8].map(i=>`<b>${label(i)}</b>`).join('')}</div>
      <svg viewBox="0 0 720 140" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="ag-fill" x2="0" y2="1"><stop stop-color="#2c8ccf" stop-opacity=".26"/><stop offset="1" stop-color="#339dcd" stop-opacity=".02"/></linearGradient></defs>
        <path d="M240 0V140M480 0V140" stroke="#a2bad1" stroke-dasharray="4 4"/>
        <path d="M0 125C120 110 143 35 240 22S392 20 480 20V140H0Z" fill="url(#ag-fill)"/>
        <path d="M0 125C120 110 143 35 240 22S392 20 480 20" stroke="#1966bf"/>
        <path d="M480 20C540 21 530 99 600 109S679 104 720 128" stroke="#ce532a"/>
      </svg>
      <span>${label(4)}</span>
    </div>
    <ol>${[12,11,13].map(i=>`<li>${label(i)}</li>`).join('')}</ol>
    </figure><div class="ag-point"><b>${s[10][0]}</b><br>${s[10].slice(1).join('<br>')}</div>`;
}

export function responseMap(){
  const actions=[
    '<circle cx="17" cy="21" r="12"/><circle cx="31" cy="21" r="12"/><circle cx="24" cy="33" r="12"/>',
    '<rect x="5" y="9" width="38" height="33" rx="5"/><path d="M5 20h38M15 5v9m18-9v9M14 28h4m6 0h4m6 0h1M14 35h4m6 0h4"/>',
    '<circle cx="24" cy="24" r="20"/><path d="M4 24h10l5-11 8 22 5-11h12"/>',
    '<path d="M24 14v10M9 33v-9h30v9"/><rect x="17" y="3" width="14" height="11" rx="2"/><rect x="2" y="33" width="14" height="11" rx="2"/><rect x="32" y="33" width="14" height="11" rx="2"/>'
  ];
  return `<h3>${sourceRows(6)[17].join(' ')}</h3>
   <div class="ag-actions">${actions.map((icon,i)=>{
     const [num,title]=sourceRows(7+i)[0][0].split(' : ');
     return `<button type="button" data-ag-goto="${6+i}"><svg aria-hidden="true" viewBox="0 0 48 48">${icon}</svg><span><b>${num}</b>${title}</span></button>`;
   }).join('')}</div>`;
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

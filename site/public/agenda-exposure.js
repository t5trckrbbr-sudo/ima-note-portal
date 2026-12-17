import {slides} from './risk-agenda-data.js';

// Membership follows the three outlines in the original PPT, not a current legal classification.
const lenses = [
  ['그룹별','효성 계열',[3,4],'효성중공업과 효성첨단소재를 같은 그룹으로 묶어 한도를 살핍니다.'],
  ['업종별','반도체',[0,1],'SK하이닉스와 삼성전자는 소속 그룹이 달라도 반도체 업황에 함께 영향을 받습니다.'],
  ['테마별','AI 투자',[0,1,2,3],'AI 투자가 둔화되면 반도체뿐 아니라 발전·전력기기 수요도 함께 줄어들 수 있습니다.']
];
const firms = slides[7].shapes.slice(2,7).map(parts=>parts.join(''));
const chip='M5 5H19V19H5Z M9 9H15V15H9Z M9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22';
const symbols=[chip,chip,'M2 21H22M5 21Q9 15 7 5H17Q15 15 19 21M8 9H16M3 5Q2 3 4 2M20 5Q19 3 21 2','M14 2L4 14H11L10 22L20 10H13Z','M12 2L22 7L12 12L2 7ZM2 12L12 17L22 12M2 17L12 22L22 17'];
const colors=['#1966bf','#008678','#df752c','#63789b'];
const controls=(key,name,options,active)=>`<div class="agx-select" role="group" aria-label="${name}">${options.map((label,i)=>`<button type="button" data-agx="${key}" data-agx-option="${i}" aria-pressed="${i===active}">${label}</button>`).join('')}</div>`;
function network(index){
  const [,focus,members,summary]=lenses[index];
  const rows=firms.map((name,i)=>`<div class="agx-firm${members.includes(i)?' agx-active':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[i]}"/></svg>${name}</div>`).join('');
  const curves=members.map(i=>`<path d="M0 ${10+i*20} C45 ${10+i*20} 55 50 100 50"/>`).join('');
  return `<div class="agx-net">
    <div class="agx-companies">${rows}</div>
    <svg class="agx-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${curves}</svg>
    <div class="agx-hub"><strong>${focus}</strong><span>${members.length}개사</span></div>
  </div><p class="agx-insight"><strong>${members.map(i=>firms[i]).join(' · ')}</strong> ${summary}</p>`;
}
// Illustrative units only. Each theme retains the same total across scenarios.
const profiles=[
  [[1,1,0,0],[5,1,1,1],[0,1,0,0],[0,0,1,0]],
  [[2,1,0,0],[1,1,1,0],[2,0,0,1],[1,1,1,0]]
];
const themes=['AI','구경제','바이오','내수소비'];
function maturity(onlyAI){
  const legend=themes.slice(0,onlyAI?1:4).map((t,i)=>`<span><i style="background:${colors[i]}"></i>${t}</span>`).join('');
  return `<div class="agx-legend">${legend}</div><div class="agx-pair">${profiles.map((profile,p)=>{
    const columns=profile.map(row=>row.slice(0,onlyAI?1:4));
    const totals=columns.map(row=>row.reduce((a,b)=>a+b,0));
    const bars=columns.map((row,i)=>`<div class="agx-col">
      <div class="agx-stack" role="img" aria-label="T+${i+1} 합계 ${totals[i]}, ${row.map((v,j)=>themes[j]+' '+v).join(', ')}">
        <b>${totals[i]}</b>${row.map((v,j)=>v?`<i style="height:${v*10}%;background:${colors[j]}"></i>`:'').reverse().join('')}
      </div><span>T+${i+1}</span></div>`).join('');
    return `<div class="agx-case"><div><strong>${p?'만기 분산':'만기 집중'}</strong><span>최대 ${Math.max(...totals)} / ${totals.reduce((a,b)=>a+b,0)}</span></div><div class="agx-plot">${bars}</div></div>`;
  }).join('')}</div>
  <p class="agx-insight">${onlyAI?'AI 자산 6단위 중 한 구간에 돌아오는 최대 물량이 5단위에서 2단위로 줄어듭니다. AI 투자 둔화에 대한 노출은 그대로입니다.':'전체 12단위를 그대로 두고 만기만 나눠도 한 구간에 돌아오는 최대 물량이 8단위에서 3단위로 줄어듭니다. 각 구간의 부채 상환액도 함께 확인해야 합니다.'}</p>`;
}
const sections={
  7:['같은 다섯 기업의 공통 위험','기업 분류 기준',lenses.map(l=>l[0]),2,network,'원문 8쪽의 분류 예시입니다. 선은 공통 분류를 나타내며 보유액이나 거래 관계를 뜻하지 않습니다.'],
  8:['총잔액이 같을 때의 만기 분포','만기 비교 대상',['전체 테마','AI만 보기'],0,maturity,'설명용 가상 수치입니다. T+1~T+4는 각각 6개월씩 나눈 네 만기 구간입니다.']
};
export function exposureFigure(n){
  const [title,group,options,active,render,caption]=sections[n];
  return `<figure class="agx">
    <div class="agx-head"><figcaption>${title}</figcaption>${controls(n,group,options,active)}</div>
    <small>${caption}</small>
    <div data-agx-body aria-live="polite" aria-atomic="true">${render(active)}</div>
  </figure>`;
}
export function bindExposure(root){
  function select(event){
    const button=event.target.closest('button[data-agx]');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    const figure=button.closest('.agx');
    for(const b of figure.querySelectorAll('[data-agx]')) b.setAttribute('aria-pressed',String(b===button));
    figure.querySelector('[data-agx-body]').innerHTML=sections[button.dataset.agx][4](Number(button.dataset.agxOption));
  }
  root.addEventListener('click',select);
  return ()=>root.removeEventListener('click',select);
}

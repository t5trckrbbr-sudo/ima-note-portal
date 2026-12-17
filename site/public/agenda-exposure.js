import {slides} from './risk-agenda-data.js';

import {escape} from './agenda-source.js';
const source=(page,index,separator=' ')=>slides[page].shapes[index].map(escape).join(separator);

// Membership follows the three outlines in the original PPT, not a current legal classification.
const lenses = [
  [source(7,15),[3,4]],
  [source(7,16),[0,1]],
  [source(7,17),[0,1,2,3]]
];
const firms = [2,3,4,5,6].map(i=>source(7,i,''));
const chip='M5 5H19V19H5Z M9 9H15V15H9Z M9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22';
const symbols=[chip,chip,'M2 21H22M5 21Q9 15 7 5H17Q15 15 19 21M8 9H16M3 5Q2 3 4 2M20 5Q19 3 21 2','M14 2L4 14H11L10 22L20 10H13Z','M12 2L22 7L12 12L2 7ZM2 12L12 17L22 12M2 17L12 22L22 17'];
const colors=['#1966bf','#008678','#df752c','#63789b'];
const controls=(key,name,options,active)=>`<div class="agx-select" role="group" aria-label="${name}">${options.map((label,i)=>`<button type="button" data-agx="${key}" data-agx-option="${i}" aria-pressed="${i===active}">${label}</button>`).join('')}</div>`;
function network(index){
  const [focus,members]=lenses[index];
  const rows=firms.map((name,i)=>`<div class="agx-firm${members.includes(i)?' agx-active':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[i]}"/></svg>${name}</div>`).join('');
  const curves=members.map(i=>`<path d="M0 ${10+i*20} C45 ${10+i*20} 55 50 100 50"/>`).join('');
  return `<div class="agx-net">
    <div class="agx-companies">${rows}</div>
    <svg class="agx-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${curves}</svg>
    <div class="agx-hub"><strong>${focus}</strong><span>${members.length}개사</span></div>
  </div><p class="agx-insight"><strong>${members.map(i=>firms[i]).join(' · ')}</strong></p>`;
}
// The last original maturity bucket has no theme label. The example below is independent.
function originalMaturities(){
  const periods=[[29,17,21,22],[30,28,25,24],[32,18,27],[31,19]];
  return `<figure class="agx agx-source">
    <figcaption>${source(8,2)}</figcaption>
    <div class="agx-periods">${periods.map(([term,heading,...labels])=>`
      <div><span>${source(8,term)}</span><b>${source(8,heading)}</b>
      <div>${labels.map(i=>`<span>${source(8,i)}</span>`).join('')}</div></div>`).join('')}
    </div>
    <div class="agx-insight">${slides[8].shapes[33].map((line,i)=>i===0?`<strong>${escape(line)}</strong>`:`<div>${escape(line)}</div>`).join('')}</div>
  </figure>`;
}
// Illustrative units only. Each theme retains the same total across scenarios.
const profiles=[
  [[1,1,0,0],[5,1,1,1],[0,1,0,0],[0,0,1,0]],
  [[2,1,0,0],[1,1,1,0],[2,0,0,1],[1,1,1,0]]
];
const themes=[21,22,24,27].map(i=>source(8,i));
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
  }).join('')}</div>`;
}
const sections={
  7:['기업 분류 기준','기업 분류 기준',lenses.map(l=>l[0]),2,network,'PPT 8쪽 분류 예시 · 선은 선택한 분류에 속하는 기업을 연결합니다.'],
  8:['만기 분포 비교 · 설명용 가상 수치','만기 비교 대상',['전체 테마','AI만 보기'],0,maturity,'원문과 별개의 예시입니다. T+1~T+4는 각각 6개월씩 나눈 네 만기 구간입니다.']
};
export function exposureFigure(n){
  const [title,group,options,active,render,caption]=sections[n];
  return `${n===8?originalMaturities():''}<figure class="agx">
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

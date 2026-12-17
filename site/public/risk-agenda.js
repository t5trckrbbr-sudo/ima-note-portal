import {slides,charts} from './risk-agenda-data.js';
import {riskByline} from './risk-byline.js';
import {chapterReview} from './risk-review.js';
import {reportNavigation,bindReportNavigation} from './report-navigation.js';

import {overviewGraphic,supplyChain,domesticFlow,fundingGraphic,cycleGraphic,responseMap,bindVisuals} from './agenda-visuals.js';
import {exposureFigure,bindExposure} from './agenda-exposure.js';
import {crisisFigure} from './agenda-crisis.js';

const labels=['핵심 논지','세계 질서','한국의 자금 흐름','증권업','한투의 선택','대응 방향','테마 집중','만기 분산','위기 징후','의사결정'];
const titles=['자금의 이동에서 위기 대응까지','세계화 이후의 질서와 AI 투자','가계와 정부의 자금은 어디로 향할까?','수신 확대가 증권사 수익성을 높일까?','한국투자증권은 언제 속도를 늦춰야 할까?','외형 성장에 필요한 네 가지 대응','서로 다른 기업도 같은 투자에 의존한다','같은 테마에 투자하더라도 만기는 나눈다','시장 변동성이 커지기 전에 무엇을 볼까?','위기를 알아도 자산을 줄이지 못하는 이유'];
const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const text=(n,i)=>slides[n].shapes[i].map(escape).join('<br>');
const paras=a=>a.map(t=>`<p>${escape(t)}</p>`).join('');
const num=x=>x.toLocaleString('ko-KR',{maximumFractionDigits:2});
const grid=(a,cls='')=>`<div class="ag-grid ${cls}">${a.map(t=>`<div>${t}</div>`).join('')}</div>`;

const fold=(title,body)=>`<details><summary>${title}</summary>${body}</details>`;
function table(caption,cols,rows){
 return `<div class="ag-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${cols.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(([k,...v])=>`<tr><th scope="row">${k}</th>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function trend(i){
 const [dates,values]=charts[i], name=['서울 중위가격','출생아 수','실질 GDP 성장률'][i], unit=['억 원','명','%'][i];
 const low=Math.min(...values,0),high=Math.max(...values),y=v=>6+86*(high-v)/(high-low);
 const points=values.map((v,j)=>`${4+232*j/(values.length-1)},${y(v)}`).join(' ');
 return `<h3>${name} <small>${unit}</small></h3><strong>${num(values[0])} → ${num(values.at(-1))}</strong>
 <svg class="ag-series" viewBox="0 0 240 100" aria-hidden="true"><path d="M4 ${y(0)}H236" stroke="#90abc6" stroke-dasharray="3 3"/><polygon points="4,${y(0)} ${points} 236,${y(0)}" fill="#1966bf" opacity=".1"/><polyline points="${points}" fill="none" stroke="#1264af" stroke-width="2.4" stroke-linejoin="round"/><circle cx="236" cy="${y(values.at(-1))}" r="3.6" fill="#e67813"/></svg>
 <div class="ag-ends"><small>${dates[0]}</small><small>${dates.at(-1)}</small></div>
 ${fold('시계열 수치',table(name,['기간',unit],dates.map((d,j)=>[d,num(values[j])])))}`;
}
function bars(){
 const [firms,profit,capital]=charts[3], max=Math.max(...profit,...capital);
 return `<figure class="ag-chart"><figcaption>증권사별 누적 순이익과 자본 증가액 <small>조 원</small></figcaption>
 <div class="ag-legend"><span>누적 순이익 · 2021~2025년 3분기</span><span>자본 증가 · 2020년 말 대비 2025년 3분기</span></div>
 ${firms.map((f,i)=>`<div class="ag-bars"><b>${f}</b>${[profit[i],capital[i]].map((x,k)=>`<div><i style="width:${x/max*100}%"></i></div><span><span class="sr-only">${k?'자본 증가':'누적 순이익'} </span>${x.toFixed(2)}<span class="sr-only">조 원</span></span>`).join('')}</div>`).join('')}</figure>`;
}
function clipping(i,title){
 const url=`./agenda-figure-${i}.${i===8?'jpeg':'png'}`;
 return `<figure><figcaption>${title}</figcaption><a href="${url}" target="_blank" rel="noopener"><img alt="${title} 원문 확대" loading="lazy" src="${url}"></a></figure>`;
}
function figure(n){
 const t=i=>text(n,i);
 const s=slides[n].shapes;
 switch(n){
 case 1:return overviewGraphic()+fold('원문 · 핵심 논지',`<p>${t(3)}</p>`+grid([7,12,17,22].map((i,j)=>`<b>0${j+1}　${t(i)}</b><p>${t(i+1)}</p>`),'ag-flow'));
 case 2:return supplyChain()+fold('원문 도식 · 세계 질서의 변화',grid([2,3,4,5].map(i=>`<b>${escape(s[i][0])}</b>${paras(s[i].slice(1))}`),'ag-flow'));
 case 3:return domesticFlow()+grid([2,1,0].map(trend),'ag-trends')+fold('원문 정책 자료 3건 · 이미지를 누르면 확대됩니다',grid([6,7,8].map(i=>clipping(i,t(i-4)))));
 case 4:return `<p>수신이 늘면 증권사의 수수료 수입은 커질 수 있다. 반면 운용 부문에서는 한정된 투자처를 두고 경쟁하면서 수익률이 낮아질 수 있다.</p>`+fundingGraphic()+fold('7개사별 예상 수신과 모험자본 의무액',table('7개사 예상 수신과 모험자본 보유의무 · 2025년 작성 당시 가정, 억 원',['회사','25.3Q 별도자본','수신/자본','예상 수신','의무 10%','의무 20%','의무 25%'],slides[n].table.slice(2)))+fold('금융위 규제 변경 도식 보기',clipping(9,t(1)));
 case 5:return cycleGraphic()+`<p class="ag-take">핵심은 가격이 급락하기 전에 위험 신호를 포착하고, 자산을 줄일 시점과 결정 권한을 미리 정하는 것이다.</p>`+fold('9개사 누적 순이익과 자본 증가액 비교',bars())+fold('원문 도식 · 운용손익 시나리오',grid([6,7,8].map((i,j)=>`<b>${t(i)}</b><p>${t([12,11,13][j])}</p>`),'ag-flow')+`<p>${t(10)}</p>`);
 case 6:return responseMap()+fold('원문 · 배경과 대응 방향',`<h3>${t(0)}</h3>`+grid([[5,7,8,9,11],[1,6,3,2,10],[4,12,13,14,15]].map(([k,...a])=>`<h3>${t(k)}</h3><ul>${a.map(i=>`<li>${t(i)}</li>`).join('')}</ul>`),'ag-flow'));
 case 7:case 8:return exposureFigure(n);
 case 9:case 10:return crisisFigure(n);
 }
}
function chapter(n){
 const {shapes,notes}=slides[n];
 const extra=({4:[3],7:[15,16,17],8:[2,33],9:[18,7],10:[10]})[n]||[];
 const body=[1,6].includes(n)?'':fold('원문 · '+text(n,0),`<div class="ag-body">${paras(shapes[n===4||n===5?2:1])}${extra.map(i=>`<p>${text(n,i)}</p>`).join('')}</div>`);
 return `<section class="ag-section" data-rr-panel="${n-1}"><div class="ag-kicker">${String(n).padStart(2,'0')}　${labels[n-1]}　·　PPT ${n+1}쪽</div>
 <h2 tabindex="-1">${titles[n-1]}</h2>${figure(n)}${body}
 ${notes.length?fold('발표자 메모 · 원문',paras(notes)):''}
 ${chapterReview(n)}</section>`;
}
export function renderAgenda(){
 return `<article class="rr-page ag" id="risk-agenda-report">${reportNavigation(labels)}
 <header class="ag-cover"><div class="ag-cover-text"><div class="ag-kicker">리스크관리부　/　시장 뷰</div><h1>${text(0,2)}</h1>
 <p>수신이 늘고 투자가 한곳에 몰릴 때,<br>어떤 신호를 보고 속도를 늦춰야 할까?</p>
 ${riskByline('risk-agenda')}
 <div class="ag-tools"><a class="btn" href="#risk-review">1년 리뷰 전체 보기</a><a href="./risk-agenda-20251229.pptx" download>원본 PPT 내려받기</a></div></div></header>
 ${labels.map((_,i)=>chapter(i+1)).join('')}
 <footer class="ag-tools"><a class="btn" href="#pension-risk">리스크점검 목록으로</a><a class="btn primary" href="#risk-review">1년 리뷰 전체 보기</a></footer></article>`;
}
export function bindAgenda(){
 const root=document.getElementById('risk-agenda-report');
 const nav=bindReportNavigation(root,root.querySelector('.ag-cover'));
 const releaseVisuals=bindVisuals(root,nav);
 const releaseExposure=bindExposure(root);
 return ()=>{ releaseVisuals(); releaseExposure(); nav.cleanup(); };
}

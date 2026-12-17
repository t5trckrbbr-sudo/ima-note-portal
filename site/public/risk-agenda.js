import {slides,charts} from './risk-agenda-data.js';
import {escape,sourceRows} from './agenda-source.js';
import {riskByline} from './risk-byline.js';
import {chapterReview} from './risk-review.js';
import {reportNavigation,bindReportNavigation} from './report-navigation.js';

import {overviewGraphic,dialecticGraphic,domesticFlow,fundingGraphic,cycleGraphic,responseMap,bindVisuals} from './agenda-visuals.js';
import {exposureFigure,bindExposure} from './agenda-exposure.js';
import {crisisFigure} from './agenda-crisis.js';

const labels=['핵심 논지','세계 질서','한국의 자금 흐름','증권업','한투의 선택','대응 방향','테마 집중','만기 분산','위기 징후','의사결정'];
const num=x=>x.toLocaleString('ko-KR',{maximumFractionDigits:2});
const grid=(a,cls='')=>`<div class="ag-grid ${cls}">${a.map(t=>`<div>${t}</div>`).join('')}</div>`;

const fold=(title,body)=>`<details><summary>${title}</summary>${body}</details>`;
function table(caption,cols,rows,rates){
 const head=rates
   ? cols.slice(0,4).map(t=>`<th scope="col" rowspan="2">${t}</th>`).join('')+
     `<th scope="colgroup" colspan="3">${cols[4]}</th></tr><tr>`+rates.slice(4).map(t=>`<th scope="col">${t}</th>`).join('')
   : cols.map(t=>`<th scope="col">${t}</th>`).join('');
 return `<div class="ag-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${head}</tr></thead><tbody>${rows.map(([k,...v])=>`<tr><th scope="row">${k}</th>${v.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function trend(i,title){
 const [dates,values]=charts[i], name=['서울 중위가격','출생아 수','실질 GDP 성장률'][i], unit=['억 원','명','%'][i];
 const low=Math.min(...values,0),high=Math.max(...values),y=v=>6+86*(high-v)/(high-low);
 const points=values.map((v,j)=>`${4+232*j/(values.length-1)},${y(v)}`).join(' ');
 return `<h3>${title} <small>${i===0?'':unit}</small></h3><strong>${num(values[0])} → ${num(values.at(-1))}</strong>
 <svg class="ag-series" viewBox="0 0 240 100" aria-hidden="true"><path d="M4 ${y(0)}H236" stroke="#90abc6" stroke-dasharray="3 3"/><polygon points="4,${y(0)} ${points} 236,${y(0)}" fill="#1966bf" opacity=".1"/><polyline points="${points}" fill="none" stroke="#1264af" stroke-width="2.4" stroke-linejoin="round"/><circle cx="236" cy="${y(values.at(-1))}" r="3.6" fill="#e67813"/></svg>
 <div class="ag-ends"><small>${dates[0]}</small><small>${dates.at(-1)}</small></div>
 ${fold('시계열 수치',table(name,['기간',unit],dates.map((d,j)=>[d,num(values[j])])))}`;
}
function bars(title){
 const [firms,profit,capital]=charts[3], max=Math.max(...profit,...capital);
 return `<figure class="ag-chart"><figcaption>${title} <small>조 원</small></figcaption>
 <div class="ag-legend"><span>누적 순이익 · 2021~2025년 3분기</span><span>자본 증가 · 2020년 말 대비 2025년 3분기</span></div>
 ${firms.map((f,i)=>`<div class="ag-bars"><b>${f}</b>${[profit[i],capital[i]].map((x,k)=>`<div><i style="width:${x/max*100}%"></i></div><span><span class="sr-only">${k?'자본 증가':'누적 순이익'} </span>${x.toFixed(2)}<span class="sr-only">조 원</span></span>`).join('')}</div>`).join('')}</figure>`;
}
function clipping(i,title){
 const url=`./agenda-figure-${i}.${i===8?'jpeg':'png'}`;
 return `<figure><figcaption>${title}</figcaption><a href="${url}" target="_blank" rel="noopener"><img alt="${title} 원문 확대" loading="lazy" src="${url}"></a></figure>`;
}
function figure(n,s){
 const t=i=>s[i].join('<br>');
 switch(n){
 case 1:return overviewGraphic();
 case 2:return dialecticGraphic();
 case 3:return domesticFlow()+grid([2,1,0].map(i=>trend(i,t(7-i))),'ag-trends')
   +grid([6,7,8].map(i=>clipping(i,t(i-4))))+'<small>이미지를 누르면 원본이 열립니다.</small>';
 case 4:{
   const [cols,rates,...rows]=slides[n].table.map(row=>row.map(escape));
   return fundingGraphic()+table(t(3),cols,rows,rates)+clipping(9,t(1));
 }
 case 5:return cycleGraphic()+bars(t(1));
 case 6:return grid([[5,6,7,11,8,9],[1,2,3,10],[4,12,14,15,13]].map(([k,...items])=>
   `<h3>${t(k)}</h3><ul>${items.map(i=>`<li>${t(i)}</li>`).join('')}</ul>`),'ag-flow')+responseMap();
 case 7:case 8:return exposureFigure(n);
 case 9:case 10:return crisisFigure(n);
 }
}
function chapter(n){
 const s=sourceRows(n),notes=slides[n].notes;
 const heading=s[n===1?1:0][0];
 const body=[1,6].includes(n)?'':`<ul class="ag-body">${s[n===4||n===5?2:1].map(line=>`<li>${line}</li>`).join('')}</ul>`;
 const art=figure(n,s);
 const chapterName=n===1?'01':s.at(-3)[0];
 return `<section class="ag-section" data-rr-panel="${n-1}">
 <div class="ag-kicker">${chapterName}　·　PPT ${n+1}쪽 원문</div>
 <h2 tabindex="-1">${heading}</h2>${n===2?art+body:body+art}
 ${notes.length?`<aside class="ag-notes"><h3>발표자 메모 · 원문</h3>${notes.map(note=>`<p>${escape(note)}</p>`).join('')}</aside>`:''}
 ${chapterReview(n)}</section>`;
}
export function renderAgenda(){
 const cover=sourceRows(0);
 return `<article class="rr-page ag" id="risk-agenda-report">${reportNavigation(labels)}
 <header class="ag-cover"><div class="ag-cover-text"><div class="ag-kicker">${cover[3][0]}　/　${cover[5][0]}</div><h1>${cover[2][0]}</h1>
 <p>${cover[4][0]}</p>
 ${riskByline('risk-agenda')}
 <div class="ag-tools"><a class="btn" href="#risk-review">1년 리뷰 전체 보기</a><a href="./risk-agenda-20251229.pptx" download>원본 PPT 내려받기</a></div></div>
 <div class="ag-credits"><strong>PPT 표지 원문</strong>${slides[0].table.map(([key,value])=>`<span>${escape(key)}　${escape(value)}</span>`).join('')}</div></header>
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

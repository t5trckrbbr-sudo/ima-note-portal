import {riskByline} from './risk-byline.js';
import {reportNavigation, bindReportNavigation} from './report-navigation.js';
import {tables, spans, highlights, paragraphs as p} from './trading-funds-data.js';

const sections = ['1 개요','2 투자 현황','2.1 벤치마크','2.2 이익 분배','2.3 손익','3 관리 방안','부록 1','부록 2','부록 3'];
const names = [
  '',p[3],p[7],p[12]+' · 기초자산 구성',p[17],p[24],p[31],p[37],p[43],p[51],
  '기초자산별 유동성 등급','펀드별 유동성 등급 구성','듀레이션별 투자 한도','유동성 등급별 승인 기준',
  '벤치마크 점검과 사후 관리','개별 펀드 손실한도',p[90],p[99],'주당 NAV 및 배당금 · GS, PIMCO GIS, BlackRock, JP Morgan',
  '주당 NAV 및 배당금 · PIMCO LD, HSBC, Schroder'
];
const esc = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const caption = (title, unit='') => `<div class="tf-caption"><h3>${esc(title)}</h3>${unit ? `<span>${esc(unit)}</span>` : ''}</div>`;
const notes = (...texts) => `<div class="tf-notes">${texts.map(text=>`<p>${esc(text)}</p>`).join('')}</div>`;
const emphasis = {
  2:['USD 440mil 약정, 420mil 인출'],6:['5,968억','10.1%','21.0%'],14:['손실한도 미부여'],
  16:['-217억','-4.39%'],36:['4.0%'],49:['-3%'],59:['6.77년','-112억'],
  60:['Duration 3년 이하'],61:['Tier 3 + Tier 4 자산 비중 60%'],73:['분기 기준 투자 금액의 10%','연 기준 투자금액의 15%']
};
function paragraphs(...indices) {
  return `<div class="tf-text">${indices.map(i=>{
    const text=(emphasis[i]||[]).reduce((value,key)=>value.replace(key,`<strong>${esc(key)}</strong>`),esc(p[i]));
    return `<p data-tf-p="${i}">${text}</p>`;
  }).join('')}</div>`;
}
const heading = i => `<h3 class="tf-subheading">${esc(p[i])}</h3>`;
const section = (i, title, content) => `<section class="panel tf-section" data-rr-panel="${i}" aria-labelledby="tf-section-${i}">
  <h2 id="tf-section-${i}">${esc(p[title])}</h2>${content}</section>`;

// Each coordinate refers to the original table before skipping vertically merged cells.
const markedRows = {
  2:[7,8,15,16],3:[5,9,12,16],4:[17,18],7:[6],8:[1,6,11,16],9:[4,10,16,22,28],
  11:[3],17:[7,12,17,22,27,32,36],18:[17,18,19,20],19:[17,18,19,20]
};
const indentedRows = {3:[10,11,13,14,17,18,19,20,21],5:[7,8,9],7:[4,5],11:[4,5],16:[3,4,5,6,7,10,11,12,13,14]};
const dividerRows = {3:[7],4:[5,14],5:[1,12]};
const dimensions = {1:850,2:680,3:765,4:820,5:805,6:930,7:850,8:685,9:1030,10:660,11:725,16:885,17:1180,18:1240,19:970};

function table(id) {
  const headCount=[9,18,19].includes(id) ? 2 : 1;
  const headerCells=id===2||id===9 ? 2 : 1;
  const colors = new Map();
  for (const [name,coords] of Object.entries(highlights[id]||{})) {
    for (const coord of coords) colors.set(coord,name);
  }
  function cell(value,r,c) {
    if (value===null) return '';
    const pos=`${r},${c}`;
    const [width,height]=spans[id]?.[pos]||[1,1];
    const isHead=r<headCount;
    const label=!isHead && c<headerCells;
    const tag=isHead||label ? 'th' : 'td';
    const attrs=[];
    if (isHead) attrs.push(`scope="${width>1?'colgroup':'col'}"`);
    else if (label) attrs.push('scope="row"');
    if (width>1) attrs.push(`colspan="${width}"`);
    if (height>1) attrs.push(`rowspan="${height}"`);
    const classes=[];
    if (c===0 && width===1) classes.push('tf-first');
    if (colors.has(pos)) classes.push('tf-'+colors.get(pos));
    if (id===5 && r>=13 && c>0) {
      const n=Number(value);
      attrs.push(`style="--tf-heat:${Math.round(Math.abs(n)*25)}%"`);
      classes.push(n>=0?'tf-pos':'tf-neg');
    }
    if ((id===17 && c>0 && c%2===0) || (id>=18 && r>0 && c>0 && c%4===0) || (id===6 && c===7)) classes.push('tf-end');
    if (id===17 && r===0 && c>0 && c%2===0) classes.push('tf-index');
    if (!isHead && !label && /^\(?-\d/.test(value)) classes.push('tf-negative');
    if (classes.length) attrs.push(`class="${classes.join(' ')}"`);
    return `<${tag}${attrs.length?' '+attrs.join(' '):''}>${esc(value).replaceAll('\n','<br>')}</${tag}>`;
  }
  const rows=tables[id].map((row,r)=>{
    const cls=[];
    if (markedRows[id]?.includes(r)) cls.push('tf-marked');
    if (dividerRows[id]?.includes(r)) cls.push('tf-divider');
    if (indentedRows[id]?.includes(r)) cls.push('tf-indent');
    if (id===16 && [22,24,32,45].includes(r)) cls.push('tf-shadow');
    if (id===16 && [26,27,43].includes(r)) cls.push('tf-manager');
    return `<tr class="${cls.join(' ')}">${row.map((v,c)=>cell(v,r,c)).join('')}</tr>`;
  });
  const title=esc(names[id]);
  return `<div class="tf-scroll" tabindex="0" role="region" aria-label="${title}">
    <table data-tf-table="${id}" class="tf-table ${id>=12&&id<=15?'tf-rules':''}" aria-label="${title}" style="min-width:${dimensions[id]||520}px">
      <thead>${rows.slice(0,headCount).join('')}</thead><tbody>${rows.slice(headCount).join('')}</tbody>
    </table></div>`;
}

function detail(id,title,extra='') {
  return `<details class="tf-detail"><summary>${esc(title)}</summary>${table(id)}${extra}</details>`;
}

function balances() {
  const data=tables[2];
  const dates=['2025.12','2026.03','2026.06','2026.09'];
  const rows=[1,3,5,7];
  const values=rows.map(r=>Number(data[r][2].replaceAll(',','')));
  return `<figure class="tf-figure">
    <figcaption>Trading성 펀드 인출 잔고와 전체 펀드 대비 비중</figcaption>
    <div class="tf-balance tf-key"><span>기준월 말</span><span>인출 잔고 · 억 원</span><span>종금 전체</span><span>글로벌투자운용</span></div>
    ${rows.map((r,i)=>`<div class="tf-balance">
      <span>${dates[i]}</span><div class="tf-value"><i class="tf-track" aria-hidden="true"><i style="width:${values[i]/Math.max(...values)*100}%"></i></i><b>${data[r][2]}</b></div>
      <b>${data[r+1].at(-1)}</b><b>${data[r+9].at(-1)}</b></div>`).join('')}
  </figure>`;
}

// Plot the signed reported amounts. Do not infer cumulative totals from the source rows.
function earnings() {
  const data=tables[9];
  const rows=[4,10,16,22];
  const labels=['2025년','2026년 1분기','2026년 2분기','2026년 3분기'];
  const max=Math.max(...rows.map(r=>Math.abs(Number(data[r].at(-1)))));
  return `<figure class="tf-figure">
    <figcaption>평가손익과 이익 분배를 반영한 총손익 <small>억 원</small></figcaption>
    <div class="tf-profit tf-key"><span>기간</span><span>평가손익</span><span>분배손익</span><span>총손익</span></div>
    ${rows.map((r,i)=>{
      const total=Number(data[r].at(-1));
      const w=Math.abs(total)/max*50;
      return `<div class="tf-profit">
        <span>${labels[i]}</span><span>${data[r+2].at(-1)}</span><span>${data[r+3].at(-1)}</span>
        <div class="tf-value ${total<0?'tf-loss':''}"><i class="tf-track" aria-hidden="true"><i style="left:${total<0?50-w:50}%;width:${w}%"></i></i><b>${data[r].at(-1)}</b></div>
      </div>`;
    }).join('')}
    <p class="tf-note">2025년은 최초 출자 이후 합계이며, 2026년은 각 분기의 손익입니다. 총손익은 원표에 기재된 금액입니다.</p>
  </figure>`;
}

function exposureCell(label,limit,scale) {
  const value=parseFloat(label);
  return `<div class="tf-value ${value>limit?'tf-over':''}">
    <i class="tf-track" aria-hidden="true">
      <i style="width:${100*value/scale}%"></i><em style="left:${100*limit/scale}%"></em>
    </i><b>${label}</b>
  </div>`;
}
function exposure() {
  return `<figure class="tf-figure">
    <figcaption>펀드별 유효 듀레이션과 유동성이 낮은 자산 비중</figcaption>
    <div class="tf-exposure tf-key"><span>2026년 9월 말</span><span>유효 듀레이션 · 년</span><span>Tier 3 + 4 비중</span></div>
    ${tables[3][0].slice(1).map((fund,i)=>`<div class="tf-exposure">
      <span>${esc(fund)}</span>${exposureCell(tables[3][5][i+1],3,7)}
      ${exposureCell(tables[11][3][i+1],60,100)}
    </div>`).join('')}
    <p class="tf-note"><i class="tf-tick"></i>검토 기준선은 각각 3년과 60%입니다. <strong class="tf-over">기준을 넘는 값</strong>은 주황색으로 표시했습니다.</p>
  </figure>`;
}

function management() {
  const indices=p[68].split(' · ')[1].split(', ');
  return `${paragraphs(57)}${heading(58)}${paragraphs(59,60,61)}
    ${caption(p[62])}${table(10)}${exposure()}
    ${detail(11,'7개 펀드의 Tier 1~4 비중 보기')}
    ${heading(66)}${paragraphs(67)}
    <div class="tf-bm">
      <h4>${esc(p[68].split(' · ')[0])}</h4>
      <ol>${indices.map(name=>`<li>${esc(name)}</li>`).join('')}</ol>
    </div>
    <figure class="tf-figure">
      <figcaption>격주 점검부터 운용계획 제출까지 <small>관리 방안 검토안</small></figcaption>
      <ol class="tf-process">
        <li><span>01 &nbsp; 대표 지수 4개</span><b>직전 3개월간 2.5% 이상 하락한 지수가 2개 이상</b></li>
        <li><span>02 &nbsp; 펀드별 NAV/Share</span><b>리스크관리부가 분기 중 하락률과 연초 이후 누적 하락률 점검</b></li>
        <li><span>03 &nbsp; 연초 이후 5% 이상 하락</span><b>운용부서가 운용계획과 관리 방안을 리스크관리부에 송부</b></li>
      </ol>
    </figure>
    <details class="tf-detail"><summary>점검 기준과 2026년 9월 25일 사례 보기</summary>
      ${paragraphs(69)}${notes(p[70])}${paragraphs(71)}
    </details>
    ${heading(72)}${paragraphs(73)}
    ${heading(76)}${paragraphs(77)}
    ${caption(p[78])}${table(12)}${table(13)}
    ${caption(p[82])}${table(14)}
    ${caption(p[84])}${table(15)}`;
}

function overview() {
  return `${paragraphs(2)}
    ${caption(p[3])}${table(1)}${notes(p[5])}
    ${paragraphs(6)}${balances()}
    ${detail(2,p[7]+' · 잔고와 비중 상세 보기',notes(p[9]))}
    ${paragraphs(11)}
    ${detail(3,'2026년 9월 말 펀드별 기초자산 구성과 듀레이션 보기')}
    ${paragraphs(14)}`;
}

function benchmark() {
  const footnotes=p[26].split(/ (?=주 2\))/);
  return `${paragraphs(20,21,22,23)}
    ${caption(p[24])}${table(5)}${notes(...footnotes)}
    <figure class="tf-figure tf-nav-chart">
      <figcaption>${esc(p[27])}</figcaption>
      <div class="tf-plot" tabindex="0" role="region" aria-label="펀드별 NAV와 벤치마크 추이">
        <img src="trading-nav.png" alt="2020년 이후 보유 펀드 7개의 기준가와 비교지수 추이. 코로나19 확산기와 금리 상승기에 여러 펀드의 기준가와 지수가 함께 하락했습니다." width="1342" height="677" loading="lazy">
      </div>
    </figure>
    ${paragraphs(28,29,30)}
    ${detail(6,p[31]+' · 2020년 1분기~2026년 3분기')}`;
}

export function renderTradingFunds(){
  return `<div class="rr-page tf-report" id="trading-funds-report">
    ${reportNavigation(sections)}
    <header class="tf-title">
      <span>리스크관리부 검토안 &nbsp; · &nbsp; 발행어음 편입자산 관리</span>
      <h1>${esc(p[0])}</h1>
      <p>운용부서 전결로 편입한 Income 펀드 7개</p>
      ${riskByline('trading-funds')}
    </header>
    ${section(0,1,overview())}
    ${section(1,15,`${paragraphs(16)}
      ${caption(p[17],'2026년 10월 말까지 · 평가손익 단위 억 원')}${table(4)}`)}
    ${section(2,19,benchmark())}
    ${section(3,35,`${paragraphs(36)}
      ${caption(p[37],p[38])}${table(7)}${notes(p[40],p[41])}
      ${paragraphs(42)}${detail(8,p[43]+' '+p[44])}`)}
    ${section(4,47,`${paragraphs(48,49,50)}${earnings()}
      ${detail(9,p[51]+' · 펀드별 상세 보기',notes(p[53],p[54]))}`)}
    ${section(5,56,management())}
    ${section(6,89,`${paragraphs(90)}
      <div class="tf-legend"><p>${esc(p[91])}</p><p>${esc(p[92])}</p></div>
      ${table(16)}`)}
    ${section(7,96,`${paragraphs(97,98)}
      ${caption(p[99])}${table(17)}${notes(p[101])}`)}
    ${section(8,103,`${caption(names[18],p[104])}${table(18)}
      ${caption(names[19],p[104])}${table(19)}
      <footer class="tf-bottom"><a href="#pension-risk" class="btn">리스크점검 목록으로</a></footer>`)}
  </div>`;
}

export function bindTradingFunds(){
  const root=document.getElementById('trading-funds-report');
  if(!root) return;
  return bindReportNavigation(root,root.querySelector('.tf-title')).cleanup;
}

import { reportNavigation, bindReportNavigation } from './report-navigation.js';

// Money is in KRW 100 million (억 원). Each scenario compares two plans for the same close.
const quarters = [
  ['2026.12.31', '2027년 1분기', 20],
  ['2027.03.31', '2027년 2분기', 20],
  ['2027.06.30', '2027년 3분기', 20],
  ['2027.09.30', '2027년 4분기', 20],
  ['2027.12.31', '2028년 1분기', 25]
];
const steps = ['수신 조정', '적용 시점', '한투 공시', 'IMA 회차', '특판', '부족액', '이연 손익', '실행 여력', '운영안'];
const numbering = i => String(i + 1).padStart(2, '0');
const fmt = (n, decimals = 2, fixed = false) => n.toLocaleString('ko-KR', {
  minimumFractionDigits: fixed ? decimals : 0, maximumFractionDigits: decimals
});
const money = n => n === 0 ? '0원' : (Math.abs(n)<0.01 ? '0.01억 원 미만' : fmt(n)+'억 원');
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + money(Math.abs(n));
const percent = n => fmt(n, 1) + '%';
const ratio = (n,d) => d > 0 ? Math.min(100,Math.max(0,100*n/d)) : 0;
const planDefaults = {
  close:1, note:260000, ima:40000, eligible:59000, reserve:0, delta:0,
  timing:2, tranche:3000, offer:1000, retained:50, other:0
};
const profitDefaults = spread => ({
  deferred:10000, realized:100, spread,
  holding:91, delay:30, deployed:100, margin:100, cost:0
});
const fields = {
  note:['발행어음 계획 잔액'], ima:['IMA 계획 잔액'], eligible:['전사 인정잔액 최저 예상액'],
  reserve:['추가 여유 목표'], delta:['조정 후 인정잔액 증감','억 원',-10000000],
  tranche:['IMA 회차 예상 잔액'], offer:['생략할 특판 예상 잔액'], other:['기타 순증 축소액'],
  retained:['일반 어음·IMA 잔류율','%',0,100],
  deferred:['이연할 발행어음'], realized:['투자 필요 감소 비율','%',0,100], spread:['기회비용 차이','bp',-5000,5000],
  holding:['투자 감소 기간','일',0,366], delay:['수신 이연 기간','일',1,366],
  deployed:['즉시 운용 가능 비율','%',0,100], margin:['즉시 운용 순마진','bp',-5000,5000],
  cost:['재모집 등 순비용','억 원',-10000000]
};
function checkValues(s, defaults) {
  for (const k of Object.keys(defaults)) {
    if (!fields[k]) continue;
    const [name, unit='억 원', min=0, max=10000000] = fields[k];
    if (!Number.isFinite(s[k]) || s[k]<min || s[k]>max || (unit==='일' && !Number.isInteger(s[k]))) {
      throw new RangeError(`${name}에 ${fmt(min)}~${fmt(max)}${unit} 범위의 값을 입력해 주세요.`);
    }
  }
}

export function computeVenturePlan(input = {}) {
  const s = {...planDefaults,...input};
  checkValues(s,planDefaults);
  if (!Number.isInteger(s.close) || !quarters[s.close] || ![0,1,2].includes(s.timing)) throw new RangeError('기준일과 회차 일정을 확인해 주세요.');
  if (s.tranche > s.ima || s.offer > s.note) throw new RangeError('조정 대상 회차·특판은 각 상품의 분기 말 계획 잔액 이내로 입력해 주세요.');
  const [date,quarter,rate] = quarters[s.close];
  const base = s.note+s.ima, available = s.eligible+s.delta;
  const imaCut = s.timing===2 ? s.tranche : 0;
  const noteCut = s.offer*(100-s.retained)/100;
  const cut = imaCut+noteCut+s.other;
  if (available<0 || cut>base) throw new RangeError('조정 후 잔액은 0 이상이어야 합니다. 인정액 증감과 순증 축소액을 확인해 주세요.');
  const mandate = base*rate/100, reduction = cut*rate/100, after=mandate-reduction;
  const beforeGap = Math.max(0,mandate+s.reserve-s.eligible);
  const gap = Math.max(0,after+s.reserve-available);
  const target = beforeGap*100/rate;
  return {...s,date,quarter,rate,base,imaCut,noteCut,cut,available,mandate,reduction,after,beforeGap,gap,target,
    extra:gap*100/rate, surplus:Math.max(0,available-after-s.reserve), improvement:beforeGap-gap};
}

// Independent promissory-note illustration. The duration of capital relief can differ from the sales delay.
export function deferralProfit(s) {
  checkValues(s,profitDefaults(0));
  const avoided = s.deferred*.2*s.realized/100;
  const saved = avoided*s.spread/10000*s.holding/365;
  const perBp = s.deferred*s.deployed/100*s.delay/365/10000;
  const lost = perBp*s.margin;
  return {avoided,saved,lost,net:saved-lost-s.cost,breakEven:perBp>0?(saved-s.cost)/perBp:null};
}

export function fundingChanges(balances) {
  return balances.slice(1).map(({date,note,ima},i)=>{
    const a=note-balances[i].note, b=ima-balances[i].ima, sum=a+b;
    return {date,note:a/1e9,ima:b/1e9,total:sum/1e9,notePct:100*a/sum,imaPct:100*b/sum};
  });
}

const field = (s,k) => {
  const [label,unit='억 원',min=0,max=10000000] = fields[k];
  return `<label class="vp-field"><span>${label}</span><span><input type="number" inputmode="decimal" data-vp-key="${k}" min="${min}" max="${max}" step="${unit==='일'?'1':'any'}" value="${s[k]}">${unit}</span></label>`;
};
const fieldGrid = (s,keys) => `<div class="vp-fields">${keys.map(k=>field(s,k)).join('')}</div>`;
const disclosure = (title,body) => `<details class="rr-disclosure"><summary>${title}</summary>${body}</details>`;
const columns = items => `<div class="vp-values">${items.map(([label,val,tone=''])=>`<div class="${tone}"><span>${label}</span><strong>${val}</strong></div>`).join('')}</div>`;
const miniBar = (a,b,desc) => `<div class="vp-band" role="img" aria-label="${desc}"><i style="width:${ratio(a,b)}%"></i></div>`;
const table = (headers,rows,label) => `<div class="table-wrap" tabindex="0" role="region" aria-label="${label}"><table class="data-table"><thead><tr>${headers.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function options(s,key,choices,label) {
  return `<div class="vp-choices" role="group" aria-label="${label}">${choices.map(([v,t])=>`<button type="button" data-vp-set="${key}" data-value="${v}" aria-pressed="${v===s[key]}">${t}</button>`).join('')}</div>`;
}
const part = (i,title,body) => `<section class="panel rr-section vp-step" data-rr-panel="${i}" aria-labelledby="vp-title-${i}">
  <div class="vp-caption">STEP ${numbering(i)} · ${steps[i]}</div><h2 id="vp-title-${i}" tabindex="-1">${title}</h2>${body}</section>`;
const output = (id,html) => `<div data-vp-output="${id}">${html}</div>`;
const jump = (i,label) => `<button type="button" class="vp-jump" data-vp-goto="${i}">${label}</button>`;
const reset = key => `<button type="button" class="btn" data-vp-reset="${key}">예시 복원</button>`;
const timingChoices = (s,labels) => options(s,'timing',labels.map((label,i)=>[i,label]),'IMA 납입 일정');
function verdict(s){
  if(!s.gap) return s.surplus>0 ? `의무액과 목표 여유를 채운 뒤 남는 금액은 ${money(s.surplus)}입니다.` : '의무액과 목표 여유를 모두 채웠습니다.';
  if(s.extra>s.base-s.cut) return '수신 조정만으로는 목표 여유를 채울 수 없습니다. 인정자산 확보 계획을 다시 확인하세요.';
  return `인정자산을 <b>${money(s.gap)}</b> 더 확보하거나, 수신 순증을 <b>${money(s.extra)}</b> 더 줄이면 됩니다.`;
}
function summary(s){
  const filled=ratio(s.improvement,s.beforeGap);
  const progress=s.beforeGap>0&&s.improvement>=0 ? `<div class="vp-progress-head"><b>부족액 해소율 ${percent(filled)}</b><span>${money(s.improvement)} 해소</span></div>
    ${miniBar(s.improvement,s.beforeGap,`부족액의 ${percent(filled)} 해소`)}` : '';
  return `<div class="vp-ledger"><div class="vp-ledger-title"><b>${s.date} 수신 계획 <span>·</span> ${s.quarter} 의무액</b><span>예시 가정 · 의무비율 ${s.rate}%</span></div>
    ${columns([['조정 전 부족액',money(s.beforeGap)],['수신 순증 축소',money(s.cut),'vp-blue'],['의무액 감소',money(s.reduction),'vp-teal'],['남는 부족액',money(s.gap),s.gap?'vp-amber':'vp-teal']])}
    ${progress}
    <div class="vp-verdict" role="status">${verdict(s)}</div></div>`;
}

function bridge(s){
  return `<p class="vp-note">발행어음과 IMA를 합한 분기 말 조달 계획은 <b>${fmt(s.base/1e4,4)}조 원</b>입니다. 다음 분기 인정잔액은 <b>${fmt(s.eligible/1e4,4)}조 원</b>, 목표 여유액은 ${money(s.reserve)}으로 가정합니다.</p>
    <div class="vp-math"><span>IMA 이연 <b>${money(s.imaCut)}</b></span><span>특판 생략 <b>${money(s.noteCut)}</b></span><span>기타 <b>${money(s.other)}</b></span></div>`;
}

function firstStep(s){
  return part(0,'다음 분기 모험자본이 부족하면 이번 분기 수신을 얼마나 조정할까?',`
    ${output('summary',summary(s))}
    <div class="vp-between"><h3>모집 조건을 바꿔 보세요</h3>${reset('plan')}</div>
    <div class="vp-split">
      <div><b>IMA 회차 납입일</b>${timingChoices(s,['계획 유지','분기 내 앞당김','다음 분기 이연'])}
      ${field(s,'tranche')}</div>
      <div><b>특판 생략 시 일반 어음·IMA 잔류율<span class="vp-rate"></span></b>${options(s,'retained',[[0,'0%'],[50,'50%'],[100,'100%']],'특판 생략 시 잔류율')}
      ${field(s,'offer')}</div>
    </div>
    ${output('bridge',bridge(s))}
    ${disclosure('기준일과 조달계획, 인정잔액 바꾸기',`
      <p>조달잔액 기준일</p>${options(s,'close',quarters.map(([d],i)=>[i,d]),'조달잔액 기준일')}
      ${fieldGrid(s,['note','ima','eligible','reserve','delta','other'])}
      <p>분기 말 계획 잔액에 조정 대상 특판과 회차를 포함합니다. 기타 축소액은 두 조치와 겹치지 않는 금액만 넣으세요. 인정잔액에는 중견기업·A등급 채무증권 등 합산 인정 상한과 회수 일정을 반영합니다.</p>
      <p>이 설정은 1·2·4·5·6·8단계에 함께 반영됩니다. 회차 변경으로 전사 인정잔액도 바뀐다면 증감액을 입력하세요. 실제 집행을 결정하기 전에는 규제 보고 명세와 일별 지급 여력을 확인합니다.</p>`)}
    <div class="vp-related">${jump(3,'IMA 납입 일정 비교')}${jump(4,'특판 잔류율 조정')}${jump(5,'부족액 산식')}${jump(6,'이연 손익')}</div>`);
}


const cite = (ev,key,name) => `<a href="${ev.sources[key].replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${name}</a>`;
const sources = (...items) => `<div class="vp-sources">${items.join('')}</div>`;
const rule = '<a href="?q=제4-102조의10#regulations" data-reg-jump>규정모음집 제4-102조의10</a>';
function referenceWindow(s){
  return `<div class="vp-flow">
    <div><span>${s.date} 계획 대비</span><strong>수신 1조 원 감소</strong></div>
    <b>× ${s.rate}%</b>
    <div><span>${s.quarter} 의무액</span><strong>${money(100*s.rate)} 감소</strong></div>
  </div>`;
}
function calendar(s,ev){
  return part(1,'분기 말에 줄인 수신은 어느 분기에 반영될까?',`
    <p>직전 분기 말 발행어음과 IMA의 합산 조달액에 다음 분기의 의무비율을 곱합니다.</p>
    ${options(s,'close',quarters.map(([d],i)=>[i,d]),'비교할 기준일')}
    ${output('reference',referenceWindow(s))}
    <p>3월 말 잔액만 1조 원 낮고 6월 말 원래 계획으로 돌아오면, 2분기 의무액만 2,000억 원 줄어듭니다. 같은 잔액 차이가 이어져도 분기마다 2,000억 원씩 누적되지는 않습니다.</p>
    ${disclosure('1조 원을 한 분기만 줄일 때와 계속 줄일 때', table(['수신 기준일','적용 분기','의무비율','3월 말만 축소','계속 축소'],quarters.map(([d,q,r],i)=>[d,q,r+'%',i===1?money(2000):'0원',money(100*r)]),'분기별 의무액 감소 비교'))}
    ${sources(rule,cite(ev,'원문','금융위 고시 제2025-35호 · 5·8쪽'),cite(ev,'고시','부칙 제3조 제2항'))}`);
}
function actuals(ev){
  const rows=fundingChanges(ev.balances);
  return part(2,'한투의 수신 증가를 이끈 상품은 분기마다 달랐습니다',`
    <div class="vp-between"><b>한국투자증권 · 2026년 분기별 순증 구성</b><div class="vp-key"><span>발행어음</span><span>IMA 수탁금</span></div></div>
    <div class="vp-history">${rows.map((r,i)=>`<div class="vp-row"><b>${i+1}분기</b><div>
      <div class="vp-mix" role="img" aria-label="발행어음 ${percent(r.notePct)}, IMA ${percent(r.imaPct)}"><span style="width:${r.notePct}%">${percent(r.notePct)}</span><span style="width:${r.imaPct}%">${percent(r.imaPct)}</span></div>
      <div class="vp-balance"><span>어음 +${fmt(r.note,2,true)}조</span><span>IMA +${fmt(r.ima,2,true)}조</span></div></div><strong>+${fmt(r.total,2,true)}조 원</strong></div>`).join('')}</div>
    <p>1분기에는 IMA 수탁금이 합산 순증의 <b>${percent(rows[0].imaPct)}</b>, 3분기에는 발행어음이 <b>${percent(rows[2].notePct)}</b>였습니다. 분기별로 회차 일정과 특판 중 어느 쪽을 조정할 여지가 큰지 먼저 봅니다.</p>
    ${disclosure('별도 공시 잔액과 계산 기준',table(['분기 말','발행어음','IMA 수탁금','합산 잔액'],ev.balances.map(r=>[r.date,...[r.note,r.ima,r.note+r.ima].map(v=>fmt(v/1e9,3,true)+'조 원')]),'한국투자증권 분기별 공시 잔액')+'<p>별도 주석 9·18의 반올림 전 잔액을 사용했습니다. 수탁금은 평가 변동을 포함하며 미지급보수와 선수수익은 제외합니다. 실제 모집 순유입과 조정 가능액은 사내 원장과 규제 보고 잔액에서 따로 확인합니다.</p>')}
    ${sources(...['1분기','반기','3분기'].map(k=>cite(ev,k,'한국투자증권 '+k+'보고서')))}`);
}

function trancheChart(s){
  const close=Number(s.date.slice(5,7)), first=close-2;
  const month=n=>(first+n-1)%12+1;
  const labels=['예정대로','앞당김','이연'];
  const effect=s.tranche*s.rate/100;
  return `<div class="vp-calendar">
    <div class="vp-months"><span>납입 시점</span>${Array.from({length:6},(_,i)=>`<b>${month(i)}월</b>`).join('')}<span>의무액 감소</span></div>
    ${[2,1,3].map((start,j)=>`<div class="vp-months ${j===s.timing?'vp-selected':''}">
      <strong>${labels[j]}</strong>${Array.from({length:6},(_,i)=>`<span class="${i===start?'vp-start':i>start?'vp-remain':''}">${i===start?'납입':i>start?'보유':''}</span>`).join('')}
      <strong>${j===2?money(effect):'0원'}</strong></div>`).join('')}
    </div><div class="vp-balance"><span>세로선은 ${close}월 말 기준일입니다.</span><span>납입액 ${money(s.tranche)}</span></div>
    <p class="vp-focus">${s.timing===2?`${month(3)}월 납입으로 바꾸면 ${s.quarter} 의무액이 <b>${money(effect)}</b> 줄어듭니다. ${month(5)}월 말 잔액이 계획과 같으면 그다음 분기에는 차이가 사라집니다.`:
      s.timing===1?`${month(1)}월에 납입하면 자산을 집행할 시간이 한 달 늘어납니다. ${close}월 말 합산 조달액이 같아 다음 분기 의무액도 같습니다.`:
      `기존 계획대로 ${close}월에 납입합니다. 이 회차는 ${s.quarter} 의무액 계산에 들어갑니다.`}</p>`;
}
function trancheStep(s,ev){
  return part(3,'IMA를 한 달 앞당길 때와 한 달 미룰 때',`
    <p>모집 공고일과 실제 납입일을 구분합니다. 아래는 납입한 달에 조달액으로 잡히고, 해당 회차가 전액 남아 있는 예시입니다.</p>
    <div class="vp-between">${timingChoices(s,['계획 유지','앞당김','이연'])}${field(s,'tranche')}</div>
    ${output('tranche',trancheChart(s))}
    <p class="vp-note">한투 IMA 4호는 2026년 3월 16~24일 3,000억 원을 목표로 모집했습니다. 3월 말 공시 수탁금은 약 ${fmt(ev.ima4Trust/100000,0)}억 원이었습니다.</p>
    ${sources(cite(ev,'4호','IMA 4호 모집 조건 · 이비엔'),cite(ev,'1분기','2026년 1분기 주석 9 (2)'))}`);
}
function retainedChart(s){
  const kept=s.offer-s.noteCut;
  return `<div class="vp-between"><b>특판 예상 잔액 ${money(s.offer)}</b><span>잔류율 ${percent(s.retained)}</span></div>
    ${miniBar(kept,s.offer,`다른 어음·IMA 잔류 ${money(kept)}, 합산 잔액 감소 ${money(s.noteCut)}`)}
    <div class="vp-balance"><span>다른 어음·IMA에 잔류 ${money(kept)}</span><span>합산 감소 ${money(s.noteCut)}</span></div>
    <p class="vp-focus">특판 생략에 따른 ${s.quarter} 의무액 감소분은 <b>${money(s.noteCut*s.rate/100)}</b>입니다.</p>
    ${table(['잔류율','어음·IMA 잔류','수신 감소','의무액 감소'],[0,50,100].map(p=>[p+'%',money(s.offer*p/100),money(s.offer*(100-p)/100),money(s.offer*(100-p)*s.rate/10000)]),'특판 생략 효과의 잔류율별 비교')}`;
}
function promoStep(s,ev){
  return part(4,'발행어음 특판을 생략하면 자금이 얼마나 남을까?',`
    <p>기존 만기는 일반금리로 차환합니다. 순증 목적의 특판을 생략해도 고객이 일반 발행어음이나 IMA로 옮긴 금액은 합산 잔액에 남습니다.</p>
    ${fieldGrid(s,['offer','retained'])}${output('promo',retainedChart(s))}
    <p class="vp-note">삼성증권은 2026년 9월 21일 1년물 1,000억 원을 일반 연 3.95%, 특판 4.30%에 내놓았습니다. 이틀 반 만에 완판됐지만 분기 말 순유입은 공개되지 않았습니다. 잔류율 50%는 예시입니다.</p>
    ${sources(cite(ev,'삼성','특판 조건 · 연합뉴스'),cite(ev,'완판','판매 결과 · CNB뉴스'))}`);
}
function deficit(s){
  return `<p>${s.beforeGap ? `조정 전 부족액은 <b>${money(s.beforeGap)}</b>입니다.` : '기존 계획으로도 의무액과 목표 여유액을 충족합니다.'} ${s.beforeGap ? `인정잔액이 그대로라면 수신을 <b>${money(s.target)}</b> 줄일 때 해소됩니다.` : ''}${s.target>s.base?' 현재 수신 계획을 초과하므로 인정자산 확보가 필요합니다.':''}</p>
    ${table(['점검 항목','조정 전','조정 후'],[
      ['분기 말 합산 조달액',money(s.base),money(s.base-s.cut)],
      ['다음 분기 의무액',money(s.mandate),money(s.after)],
      ['전사 인정잔액',money(s.eligible),money(s.available)],
      ['목표 여유액',money(s.reserve),money(s.reserve)],
      ['추가 확보 필요액',money(s.beforeGap),money(s.gap)]],'조정 전후 의무액과 실제 부족액')}
    ${columns([['의무액 감소',money(s.reduction),'vp-blue'],['부족액 개선',signed(s.improvement),s.improvement<0?'vp-amber':'vp-teal'],['목표 초과 인정액',money(s.surplus)]])}
    <p class="vp-note">${verdict(s)} 추가로 수신을 조정할 때는 인정잔액이 유지된다고 가정합니다.</p>`;
}
function deficitStep(s,ev){
  return part(5,'의무액이 줄어든 만큼 추가 투자도 줄어들까?',`
    <p>보유자산에서 만기·조기상환·인정 제외분을 빼고, 확정된 집행을 더합니다. 인정 상한을 적용한 다음 분기 최저 예상액으로 여유를 점검합니다.</p>
    ${fieldGrid(s,['eligible','reserve','delta'])}
    ${output('deficit',deficit(s))}
    ${disclosure('산식과 인정 상한',`<p>추가 확보 필요액 = 의무액 + 목표 여유액 − 전사 인정잔액. 결과가 음수이면 부족액은 0원입니다. 부족액 ÷ 적용비율로 필요한 수신 조정액을 계산합니다.</p>
      <p>제4-102조의10 제3항에 따라 중견기업과 해당 A등급 채무증권의 합산 인정은 제2항에 따라 운용된 총액의 30%까지입니다. 실제 보고 기준으로 한도를 적용한 잔액을 입력하세요. 최저 예상액은 내부 점검용 가정입니다. 실제 적용 시 금융감독원 세부 산정 기준을 확인합니다.</p>
      <p>예를 들어 1,000억 원이 부족한 상태에서 의무액이 2,000억 원 줄면 추가 확보 필요액은 1,000억 원만 감소합니다. 남은 1,000억 원은 여유입니다.</p>`)}
    ${sources(rule,cite(ev,'상한','금융위 고시 제2026-28호'),cite(ev,'금융위','업권 공급 실적 · 금융위'))}`);
}

function profitPanel(s,p=deferralProfit(s)) {
  const title=p.net<0?'계획대로 모집할 때 유리':p.net>0?'이연할 때 유리':'두 경우의 손익이 같습니다';
  return `${columns([['기회비용 감소',signed(p.saved),'vp-teal'],['운용이익 변동',signed(-p.lost),'vp-amber'],['순비용 반영 후 손익',signed(p.net),p.net<0?'vp-amber':'vp-teal']])}
    <div class="vp-verdict"><b>${title}</b> · ${p.breakEven===null?'즉시 운용액이 0원이어서 손익분기 순마진을 계산할 수 없습니다.':`손익분기 순마진은 <b>연 ${fmt(p.breakEven,1)}bp</b>입니다.`}</div>
    <p class="vp-note">추가 투자 필요액 ${money(p.avoided)}이 ${s.holding}일 동안 줄어드는 효과와 발행어음 모집을 ${s.delay}일 미뤘을 때의 운용이익 변화를 비교합니다.</p>`;
}
function profitStep(p){
  return part(6,'수신을 미뤄 절약하는 비용이 놓치는 운용이익보다 클까?',`
    <div class="vp-between"><b>별도 예시 · 2027년 발행어음, 의무비율 20%</b>${reset('profit')}</div>
    <p>분기 말에 순증을 줄이고 다음 달에 같은 금리로 모집하는 경우입니다. 이 계산은 앞의 회차·특판 시나리오와 독립적입니다.</p>
    ${fieldGrid(p,['deferred','delay','margin'])}
    ${output('profit',profitPanel(p))}
    ${disclosure('투자 기간, 즉시 운용 비율과 재모집 비용 조정',`
      ${fieldGrid(p,['realized','holding','spread','deployed','cost'])}
      <p>기회비용 감소 = 이연액 × 20% × 투자 필요 감소 비율 × 연간 스프레드 차이 × 투자 감소 기간 ÷ 365. 기본 차이는 포털의 정상 기업금융 150bp와 비교자산 96.3bp의 차이입니다. 이미 의무액을 채울 수 있다면 투자 필요 감소 비율을 0%로 둡니다.</p>
      <p>놓치는 운용이익 = 이연액 × 즉시 운용 가능 비율 × 연 순마진 × 이연 기간 ÷ 365. 1bp는 0.01%p입니다. 재모집·대체조달 비용에서 특판 이자 절감액을 뺀 순비용도 차감합니다.</p>`)}
    <p class="vp-note">세전 단순 비교입니다. IMA는 고객 배분, 보수와 운용 비용을 따로 확인합니다.</p>
    <a class="vp-cross" href="#invest">모험자본 기회비용 계산기와 비교 가정</a>`);
}
function feasibility(s){
  const need=Math.max(0,10000-s.cut);
  const parts=[['IMA 이연',s.imaCut],['특판 생략',s.noteCut],['기타 조정',s.other],['추가 필요',need]];
  const total=Math.max(10000,s.cut);
  return `<div class="vp-between"><b>1조 원 조정 가능성</b><span>계획한 조정액 ${money(s.cut)}</span></div>
    <div class="vp-stack" role="img" aria-label="${parts.map(([label,val])=>label+' '+money(val)).join(', ')}">${parts.map(([,val])=>`<i style="width:${ratio(val,total)}%"></i>`).join('')}</div>
    <div class="vp-key">${parts.map(([label,val])=>`<span>${label} <b>${money(val)}</b></span>`).join('')}</div>
    <p>${need>0?`1조 원을 줄이려면 추가로 <b>${money(need)}</b>의 조정 여력이 필요합니다.`:'가정상 조정 규모가 1조 원 이상입니다.'} ${s.base<10000?'현재 계획한 합산 조달액이 1조 원보다 작습니다.':''}</p>
    <div class="vp-focus">${s.gap>0?`현재 부족액 기준으로는 ${verdict(s)}`:`현재 가정에서는 부족액을 모두 해소했습니다. 수신을 더 줄일 필요는 없습니다.`}</div>`;
}
function feasibilityStep(s){
  return part(7,'IMA 한 회차와 특판으로 1조 원을 조정할 수 있을까?',`
    <p>한투의 과거 IMA 모집 목표와 삼성증권의 특판 규모를 조합한 예시입니다. 1조 원은 조정 여력을 가늠하기 위한 비교 기준입니다.</p>
    ${output('capacity',feasibility(s))}
    ${fieldGrid(s,['tranche','offer','other'])}
    <div class="vp-between">${timingChoices(s,['계획 유지','앞당김','이연'])}${field(s,'retained')}</div>
    <div class="vp-related">${jump(0,'첫 화면에서 결과 보기')}${jump(5,'인정자산 부족액 확인')}</div>`);
}
function guide(ev){
  const rows=[
    ['특판 순유입','최근 8개 분기 모집 전후 30일의 일별 잔액, 외부 유입, 내부 전환과 차환','분기 말·다음 달 말 잔액 비교'],
    ['IMA 회차','청약·납입·설정일, 고객 원본, 첫 집행일과 만기','분기 말 기준선과 회차별 납입 시점'],
    ['인정자산','만기·조기상환·인정 제외, 상한 적용액, 확정 투자와 심사 중인 거래','다음 분기 일자별 부족액과 집행 지연 시나리오'],
    ['손익·유동성','조달원가, 재모집 비용, IMA 보수와 현금흐름','일정 유지·축소·이연별 손익과 최저 현금 잔액']
  ];
  return part(8,'분기 첫 두 달에 우선 배치하고, 마지막 달에 순증을 재검토합니다',`
    <p class="vp-note">운영 제안 · 기존 약정과 고객 지급, 만기 상환과 차환 재원을 먼저 확보합니다.</p>
    <ol class="vp-month-guide">
      <li><span>1월 · 영업·운용</span><h3>모집과 집행 연결</h3>투자처와 집행일이 정해진 IMA를 먼저 편성합니다. 만기 차환과 신규 수신을 나눕니다.</li>
      <li><span>2월 · 재무·리스크</span><h3>분기 말 잔액 예측</h3>3월 말 합산 수신과 2분기 전사 인정액을 비교합니다. 회수 일정과 투자 지연을 반영합니다.</li>
      <li><span>3월 · 공동 검토</span><h3>순증분 조건부 승인</h3>인정 여유와 손익이 충분하면 유지합니다. 부족하면 미약정 특판과 신규 회차 이연을 검토합니다.</li>
    </ol>
    <p>분기 말 일시 상환 후 재유치하는 거래는 제외합니다. 다음 분기에 고객 이탈, 지연된 투자와 재모집 비용을 비교해 추정치를 보정합니다.</p>
    <p class="vp-focus">2027년 12월에는 IMA 1호 약 1.06조 원의 첫 만기와 2028년 1분기 의무비율 25%를 함께 점검합니다.</p>
    ${disclosure('실제 조정 가능액을 확인할 내부 자료',table(['대상','확인할 자료','비교할 지표'],rows,'시범 운영 검증 자료')+'<p>가명 처리 후 집계한 거래를 사용합니다. 비특판 기간과 비교할 때 공모주 청약, 급여일, 휴일과 만기 집중의 영향을 확인합니다.</p>')}
    ${sources(cite(ev,'1호','IMA 1호 모집 결과 · 뉴시스'),cite(ev,'고시','금융위 고시 제2025-35호'),'<a href="#ima-maturity">IMA 만기 타임라인</a>','<a href="?view=asset-strategy#rate-response" data-loan-jump>금리 환경 대응 · 발행 총량</a>','<a href="?q=guide-sizing-growth#questions" data-qa-jump="guide-sizing-growth">모험자본 관련 Q&A</a>')}
    <div class="vp-downloads"><b>검토 자료 · 2026.12.12</b><a href="./venture-plan-2027.pdf" target="_blank" rel="noopener">기획안 PDF</a><a href="./venture-plan-2027.pptx" download>편집용 PPT</a><a href="./venture-scenarios-2027.xlsx" download>계산표 Excel</a></div>
    <p class="vp-note">파일에는 처음 제시한 가정이 들어 있습니다. 화면에서 변경한 값은 저장되지 않습니다.</p>
    <a class="btn" href="#pension-risk">리스크점검 목록으로</a>`);
}

export function renderVenturePlan(D) {
  const ev=D.ventureFundingEvidence, s=computeVenturePlan(), p=profitDefaults(D.opportunityCostAssumptions.nominalGapAssumptionBp);
  return `<div class="rr-page vp-page" id="venture-plan-report">
    ${reportNavigation(steps.map((label,i)=>numbering(i)+' '+label))}
    <section class="rr-hero"><div class="rr-hero-eyebrow">한국투자증권 · 2027년 리스크점검 · 검토안</div>
      <div class="vp-between"><h1>모험자본 의무와 분기별 수신 계획</h1>${jump(8,'운영안과 자료 받기')}</div>
    </section>
    ${firstStep(s)}${calendar(s,ev)}${actuals(ev)}${trancheStep(s,ev)}${promoStep(s,ev)}
    ${deficitStep(s,ev)}${profitStep(p)}${feasibilityStep(s)}${guide(ev)}
  </div>`;
}

const planViews = {summary,bridge,reference:referenceWindow,tranche:trancheChart,promo:retainedChart,deficit,capacity:feasibility};
export function bindVenturePlan(D) {
  const root=document.getElementById('venture-plan-report');
  if (!root) return;
  const nav=bindReportNavigation(root);
  const plan={...planDefaults}, profit=profitDefaults(D.opportunityCostAssumptions.nominalGapAssumptionBp);
  const controls=[...root.querySelectorAll('[data-vp-key]')];
  const choices=[...root.querySelectorAll('[data-vp-set]')];
  const partialRate=root.querySelector('.vp-rate');
  function update(values, editing) {
    const financial=values===profit;
    for(const field of controls) {
      const key=field.dataset.vpKey;
      if(key in values && field!==editing) field.value=Number.isFinite(values[key])?String(values[key]):'';
    }
    for(const btn of choices) {
      if(btn.dataset.vpSet in values) btn.setAttribute('aria-pressed',String(values[btn.dataset.vpSet]===Number(btn.dataset.value)));
    }
    if(!financial){
      partialRate.textContent=Number.isFinite(plan.retained) && ![0,50,100].includes(plan.retained) ? ' · '+percent(plan.retained) : '';
    }
    const renderers=financial?{profit:profitPanel}:planViews;
    let calculated, error;
    try {
      calculated=financial ? deferralProfit(values) : computeVenturePlan(values);
    } catch(e) {
      if(!(e instanceof RangeError))throw e;
      error=e.message;
    }
    for(const [key,render] of Object.entries(renderers)) {
      const node=root.querySelector(`[data-vp-output="${key}"]`);
      if(error) {
        node.innerHTML=key==='bridge'?'':`<p role="alert" class="vp-error">${error} ${reset(financial?'profit':'plan')}</p>`;
      } else node.innerHTML=financial ? render(values,calculated) : render(calculated);
    }
  }
  root.addEventListener('input',e=>{
    const field=e.target.closest('[data-vp-key]');
    if(!field)return;
    const key=field.dataset.vpKey;
    const values=key in plan ? plan : profit;
    values[key]=field.value.trim()===''?NaN:Number(field.value);
    update(values,field);
  });
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.hasAttribute('data-vp-set')){
      plan[btn.dataset.vpSet]=Number(btn.dataset.value);
      update(plan);
    }
    if(btn.hasAttribute('data-vp-goto')){
      const i=Number(btn.dataset.vpGoto);
      nav.syncView(i);
      root.querySelector('#vp-title-'+i).focus({preventScroll:true});
    }
    if(btn.hasAttribute('data-vp-reset')){
      if(btn.dataset.vpReset==='profit') update(Object.assign(profit,profitDefaults(D.opportunityCostAssumptions.nominalGapAssumptionBp)));
      else update(Object.assign(plan,planDefaults));
    }
  });
  return nav.cleanup;
}

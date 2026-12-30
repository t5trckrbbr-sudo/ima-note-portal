// Locked to the quarter and tariff used in the 2026-12-28 review.
// Balances in 억 원, shares and rates in percentage points of total funding.
const tenors = [90,180,365];
const mixes = {A:[24,0,30], C:[9,30,15]};
const cashDefault = 10000, rollDefault = 60;
const eok = n => Math.round(n).toLocaleString('ko-KR');
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + eok(Math.abs(n));
const shareDue = (days,term) => Math.min(days/term,1);

export function fundingModel(evidence) {
  const quarter = evidence?.kisQuarterlyFunding?.find(row=>row.quarter==='2026Q4');
  const retail = evidence?.kisRetail;
  // Do not silently apply new rates or balances to this historical comparison.
  if(quarter?.avgBalanceEok!==238733 || quarter.demandSharePct!==46 || retail?.effectiveDate!=='2026-12-02' || retail.terms?.[2]?.ratePct!==3.95) return null;
  const rates = [retail.demandPct,...[0,1,3].map(i=>retail.terms[i]?.ratePct)];
  if(rates.some((v,i)=>v!==[3.10,3.10,3.60,4.15][i])) return null;
  const balance = quarter.avgBalanceEok;
  const termShare = 100-quarter.demandSharePct;
  function weighted(mix,unit) {
    return balance*mixes[mix].reduce((sum,pct,i)=>sum+pct*unit(i),0)/100;
  }
  const cost = mix => weighted(mix,i=>rates[i+1]/100);
  function due(days) {
    const initial = mix => weighted(mix,i=>shareDue(days,tenors[i]));
    const a=initial('A'), c=initial('C');
    return {a,c,delta:c-a};
  }
  // Between 90 and 180 days, the difference in amounts due is linear.
  const d90=due(90).delta, d180=due(180).delta;
  const cross=90-90*d90/(d180-d90);
  function stress(renewal,cash) {
    const {a,c}=due(30), runoff=(100-renewal)/100;
    const required = shortAmount => shortAmount*runoff;
    function minimumYearShare(halfYearShare) {
      const remaining=termShare-halfYearShare;
      const outflow=pct=>required(balance/100*(halfYearShare*30/180+(remaining-pct)*30/90+pct*30/365));
      if(outflow(0)<=cash) return 0;
      if(outflow(remaining)>cash) return null;
      return (outflow(0)-cash)/(outflow(0)-outflow(remaining))*remaining;
    }
    return {a:required(a),c:required(c),minimumYearShare};
  }
  // Separate 5%p conversion trials, holding all other liabilities unchanged.
  const conversions=[90,180,270].map((days,i)=>{
    const rate=retail.terms[i].ratePct;
    const moved=balance*.05;
    return {
      days,rate,
      premium:moved*(rates[3]-rate)/100,
      relief:moved*(30/days-30/365)*.40,
      breakEven:(rates[3]*365-rate*days)/(365-days)
    };
  });
  // A permanent parallel shock is reflected at each existing contract's first rollover.
  const avgDays = mix=>weighted(mix,i=>tenors[i]/2);
  const switchBp=(cost('A')-cost('C'))*365*10000/(avgDays('A')-avgDays('C'));
  return {balance,rates,cross,cost,due,stress,conversions,switchBp};
}

function chart(model) {
  const {due,cross}=model, at90=due(90).delta, at180=due(180).delta;
  const x=day=>100*day/365;
  const y=value=>100*(22000-value)/35000;
  const zero=y(0);
  return `<figure class="alm-curve">
    <figcaption><b>누적 만기도래액 차이</b><span>C안 − A안 · 조 원</span></figcaption>
    <div class="alm-plot" role="img" aria-label="C안의 누적 만기도래액은 90일에 A안보다 ${eok(-at90)}억 원 적고 180일에 ${eok(at180)}억 원 많다. 365일에는 같아진다.">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${[-10000,0,10000,20000].map(t=>`<path d="M0 ${y(t)} H100" stroke="${t===0?'#758fa9':'#d7e4ec'}" vector-effect="non-scaling-stroke"/>`).join('')}
        ${[[0,90,cross,at90,'#08786f'],[cross,180,365,at180,'#b04b19']].map(([start,peak,end,value,color])=>`
          <path d="M${x(start)} ${zero} L${x(peak)} ${y(value)} L${x(end)} ${zero}" fill="${color}" fill-opacity=".14" stroke="${color}" stroke-width="3" vector-effect="non-scaling-stroke"/>`).join('')}
      </svg>
      ${[-1,0,1,2].map(t=>`<span class="alm-axis" style="top:${y(t*10000)}%">${t}</span>`).join('')}
      ${[0,90,180,270,365].map(t=>`<span class="alm-day" style="left:${x(t)}%">${t}일</span>`).join('')}
      <span class="alm-point alm-more" style="left:${x(180)}%;top:${y(at180)}%">+${(at180/10000).toFixed(2)}조</span>
      <span class="alm-point alm-less" style="left:${x(90)}%;top:${y(at90)}%">−${(-at90/10000).toFixed(2)}조</span>
      <span class="alm-cross" style="left:${x(cross)}%;top:${zero}%">약 120일</span>
    </div>
    <p class="alm-caption">0선 아래에서는 C안, 위에서는 A안의 만기도래액이 더 적다. 두 안의 차이는 약 ${cross.toFixed(2)}일에 방향을 바꾼다.</p>
  </figure>`;
}

function fundingTest(model,renewal,cash) {
  const {a,c,minimumYearShare}=model.stress(renewal,cash);
  const remaining=n=>Math.abs(n)<.5?'균형':eok(Math.abs(n))+'억 '+(n>0?'여유':'부족');
  const boundary=pct=>{
    const value=minimumYearShare(pct);
    return value===null?'충족 불가':value.toFixed(2)+'%';
  };
  return `<div class="alm-stress">
    ${[['A',a],['C',c]].map(([name,need])=>`<div><span>${name}안 · 30일 필요 원금</span><strong>${eok(need)}억 원</strong><small class="${need>cash?'alm-more':'alm-less'}">${remaining(cash-need)}</small></div>`).join('')}
    <div><span>180일물 30% 고정 시</span><strong>${boundary(30)}</strong><small>총수신 대비 1년물 하한</small></div>
    </div>
    <p>180일물 비중을 고정하고 남는 기간물을 90일물과 1년물로 나눴다. 30일 동안 재예치되지 않는 원금이 가용액 이내가 되려면 1년물이 최소 얼마나 필요할까?</p>
    <dl class="alm-floors">${[0,10,20,30].map(pct=>`<div><dt>180일물 ${pct}%</dt><dd>${boundary(pct)}</dd></div>`).join('')}</dl>`;
}

// Incremental liquidity carrying cost only. It is not a shock to rollover rates.
export function carryCost(model,renewal,share,days,netBp) {
  const saved=model.cost('A')-model.cost('C');
  const difference=day=>model.due(day).delta*(100-renewal)/100;
  const buffer=difference(180)*share/100;
  const exposure=buffer*days/365;
  const cost=exposure*netBp/10000;
  return {saved,buffer,cost,net:saved-cost,threshold:exposure>0?saved*10000/exposure:null,
    runoff30:difference(30),runoff90:difference(90),runoff180:difference(180)};
}
const carryInputs=[
  ['share','추가 확보 비율',0,100,5,100,'%'],
  ['days','보유기간',1,365,1,365,'일'],
  ['bp','연 순보유비율',0,100,1,25,'bp']
];
function carryResults(model,renewal,share,days,bp) {
  const v=carryCost(model,renewal,share,days,bp);
  const money=n=>(Math.abs(n)<.005?'':n<0?'−':'+')+Math.abs(n).toFixed(2)+'억 원';
  const barMax=Math.max(v.saved,v.cost);
  return `<p>위의 재예치율 <b>${renewal}%</b>를 적용하면 C안의 미재예치 원금은 A안에 비해 30일 <b>${signed(v.runoff30)}억 원</b>, 90일 <b>${signed(v.runoff90)}억 원</b>, 180일 <b>${signed(v.runoff180)}억 원</b>이다.</p>
    <div class="alm-carry-plot">
      ${[['이자 절감',v.saved],['추가 보유비',v.cost]].map(([title,n])=>`<div><span>${title}</span><span aria-hidden="true"><i style="width:${100*n/barMax}%"></i></span><b>${n.toFixed(2)}억 원</b></div>`).join('')}
    </div>
    <div class="alm-stress">
      <div><span>추가로 확보할 금액</span><strong>${eok(v.buffer)}억 원</strong><small>180일 차액의 ${share}% 가정</small></div>
      <div><span>C안의 연간 손익 차이</span><strong class="${v.net<0?'alm-more':'alm-less'}">${money(v.net)}</strong><small>이자 절감액에서 ${days}일 보유비 차감</small></div>
      <div><span>손익분기 연 순보유비율</span><strong>${v.threshold===null?'해당 없음':v.threshold.toFixed(2)+'bp'}</strong><small>${v.threshold===null?'추가 보유액이 없다':'이자 절감액과 보유비가 같아지는 지점'}</small></div>
    </div>`;
}
function carryPanel(model) {
  return `<div class="alm-example alm-carry">
    <h3>추가 유동성을 확보해도 C안이 더 저렴할까?</h3>
    <p>180일 미재예치 원금 차액 중 일부를 추가로 확보하면 그 자금을 조달한 비용과 운용수익의 차이만큼 보유비가 든다. 기본값은 차액 전부를 1년간 확보하는 강한 가정이다. 실제 필요액은 자산 회수와 가용 현금까지 반영한 최대 누적 부족액으로 판단한다.</p>
    <div class="alm-controls">${carryInputs.map(([key,label,min,max,step,value,unit])=>`<label>${label}<output for="alm-carry-${key}">${value}${unit}</output>
      <input id="alm-carry-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}</div>
    <div id="alm-carry-out" aria-live="polite" aria-atomic="true">${carryResults(model,rollDefault,...carryInputs.map(f=>f[5]))}</div>
    <div class="alm-actions"><button class="btn" type="button" id="alm-month">30일만 보유</button><button class="btn" type="button" id="alm-carry-reset">보유 가정 복원</button></div>
    <p class="alm-caption">순보유비 = 추가 확보액 × 연 순보유비율 × 보유일수 ÷ 365. 30일 가용 원화는 앞선 단기 제약에만 쓴다. 재예치율은 두 계산에 함께 적용한다. 차환금리 38.4bp 상승 시험과는 별개이며 이미 FTP나 실제 이자에 반영된 비용은 다시 차감하지 않는다.</p>
  </div>`;
}

export function fundingScenarios(evidence) {
  const model=fundingModel(evidence);
  if(!model) return '<section class="panel rr-section" data-rr-panel="6"><h2>조달만기 시뮬레이션</h2><p>2026년 4분기 잠정 평잔과 12월 2일 고시금리를 확인할 수 없어 계산을 보류했다.</p></section>';
  const {balance,rates,due,cost}=model;
  return `<section class="panel rr-section" data-rr-panel="6" aria-labelledby="alm-mix">
    <div class="alm-topic">당사 조달만기 시뮬레이션 · 검토중</div>
    <h2 id="alm-mix">1년물을 줄여도 90일 만기 부담이 작아지는 이유는?</h2>
    <p>A안에서 90일물과 1년물을 각각 15%p씩 줄이고 180일물로 옮긴 것이 C안이다. <b>1년물은 30%에서 15%로 줄어도 180일 이상 비중은 30%에서 45%로 늘어난다.</b> 90일 안에 만기가 오는 단기물이 줄지만, 180일에는 6개월물이 전부 돌아온다.</p>
    <div class="alm-stress">
      <div><span>C안의 연간 이자비용</span><strong>${(cost('A')-cost('C')).toFixed(1)}억 원 절감</strong><small>A안 대비 · 고시금리 유지</small></div>
      <div><span>90일 누적 만기도래액</span><strong class="alm-less">${eok(-due(90).delta)}억 원 감소</strong><small>C안의 상환 부담이 작다</small></div>
      <div><span>180일 누적 만기도래액</span><strong class="alm-more">${eok(due(180).delta)}억 원 증가</strong><small>A안의 상환 부담이 작다</small></div>
    </div>
    <h3>두 가지 조달 구성과 비용</h3>
    <p><a href="?view=quarterly-funding#rate-response">2026년 4분기 잠정 수신 평잔</a> ${eok(balance)}억 원과 수시물 비중을 사용했다. 기간물별 비중은 비교를 위한 가정이다. 아래 금리는 <a href="${evidence.kisRetail.url}" target="_blank" rel="noopener">2026.12.02 한국투자증권 개인 고시금리</a>다.</p>
    <div class="alm-table-wrap"><table class="alm-table alm-compact">
      <caption>총수신 대비 잔액 비중 · 금리는 연 기준</caption>
      <thead><tr><th scope="col">조달만기</th><th scope="col">고시금리</th><th scope="col">A안</th><th scope="col">C안</th></tr></thead>
      <tbody>${['수시물','90일','180일','365일'].map((name,i)=>`<tr><th scope="row">${name}</th><td>${rates[i].toFixed(2)}%</td><td>${i?mixes.A[i-1]:46}%</td><td>${i?mixes.C[i-1]:46}%</td></tr>`).join('')}</tbody>
    </table></div>
    <p>같은 잔액을 같은 금리로 계속 유지하면 기간물 연간 이자비용은 A안 <b>${cost('A').toLocaleString('ko-KR',{maximumFractionDigits:1})}억 원</b>, C안 <b>${cost('C').toLocaleString('ko-KR',{maximumFractionDigits:1})}억 원</b>이다. 수시물 이자는 두 안이 같아 비교에서 뺐다.</p>
    <details class="alm-sources"><summary>차환금리가 얼마나 오르면 17.9억 원의 절감 효과가 사라질까?</summary>
      <p>금리가 지금 일제히 오른 뒤 1년 동안 유지되고, 첫 만기부터 상승폭을 전액 반영해 같은 만기로 계속 차환한다고 가정했다. C안은 금리가 더 일찍 바뀌므로 <b>약 ${model.switchBp.toFixed(1)}bp 상승</b>하면 두 안의 첫해 이자비용이 같아진다. 그보다 더 오르면 A안의 이자가 더 적다.</p>
      <p>잔존만기가 균등하면 첫 금리 변경까지 평균 약정일수의 절반이 걸린다. 만기별 잔액에 금리 상승폭과 첫해 중 변경 금리가 적용되는 기간 비율을 곱해 추가 이자를 계산했다. 만기별 금리차가 달라지거나 재조달이 막히면 결과도 달라진다.</p>
    </details>
    <h3>현재 잔액 중 언제까지 얼마를 갚아야 할까?</h3>
    ${chart(model)}
    <div class="alm-table-wrap" tabindex="0" role="region" aria-label="시점별 기간물 누적 만기도래액"><table class="alm-table">
      <caption>기존 기간물 원금 · 억 원</caption>
      <thead><tr><th scope="col">경과일</th><th scope="col">A안</th><th scope="col">C안</th><th scope="col">C안 − A안</th></tr></thead>
      <tbody>${[30,90,120,180,365].map(days=>{
        const {a,c,delta}=due(days);
        return `<tr><th scope="row">${days}일</th><td>${eok(a)}</td><td>${eok(c)}</td><td class="${delta<0?'alm-less':delta>0?'alm-more':''}">${signed(delta)}</td></tr>`;
      }).join('')}</tbody>
    </table></div>
    <p class="alm-caption">각 잔액의 남은 만기가 고르게 분포하고 만기마다 한 번씩 돌아온다고 가정했다. 차액은 반올림 전에 계산했다. 이 표는 수시물 유출과 자산 회수, 중도해지, 신규 발행, 재예치를 제외한 만기 총액이다. 실제 자금 부족액과는 다르다.</p>
    <div class="alm-example alm-funding-test">
      <h3>30일 안에 재예치되지 않는 원금은 감당할 수 있을까?</h3>
      <p>수시물 인출 등 다른 지급 수요와 안전여유를 제외한 원화를 기간물 상환에 쓴다고 본다. 재예치율 60%와 가용액 1조 원은 시험용 가정이다.</p>
      <div class="alm-controls">
        <label>기간물 재예치율 <output id="alm-renewed" for="alm-renewal">60%</output>
          <input id="alm-renewal" type="range" min="0" max="100" step="1" value="${rollDefault}"></label>
        <label>30일 가용 원화 <output id="alm-cash-amount" for="alm-cash">10,000억 원</output>
          <input id="alm-cash" type="range" min="0" max="30000" step="100" value="${cashDefault}"></label>
      </div>
      <div id="alm-constraint" aria-live="polite" aria-atomic="true">${fundingTest(model,rollDefault,cashDefault)}</div>
      <p class="alm-caption">각 하한은 총수신 대비 비중을 소수 둘째 자리로 반올림했다. ‘충족 불가’는 남은 기간물을 전부 1년물로 바꿔도 가용액이 부족한 경우다. 이 하한은 30일만 본 결과다.</p>
      <button type="button" class="btn" id="alm-defaults">기본 가정으로 복원</button>
    </div>
    <details class="alm-sources"><summary>산식과 데이터 한계</summary>
      <p>누적 만기도래액은 만기별 잔액에 ‘경과일 ÷ 약정일수’와 1 중 작은 값을 곱해 합산한다. 30일 필요 원금은 이 중 재예치되지 않는 금액이다. 기간물마다 같은 재예치율을 썼다. 기본 가용액 1조 원에 맞추려면 A안은 최소 ${((1-cashDefault/due(30).a)*100).toFixed(2)}%, C안은 ${((1-cashDefault/due(30).c)*100).toFixed(2)}%를 재예치해야 한다.</p>
      <p>1년물 하한은 남은 기간물이 모두 90일물일 때의 부족액을 1년물로 전환할 때 줄어드는 필요 원금으로 나눠 구한다. 270일물은 이번 비교에서 제외했다. 연간 이자는 만기별 잔액에 고시금리를 곱해 합산했다. 금리가 바뀌는 경우에는 차환 비용도 달라진다. 앞의 1,000억 원 전환 예시는 별도의 잔존만기와 금리를 적용한다.</p>
    </details>
    ${carryPanel(model)}
    <details class="alm-sources"><summary>1년물 비중을 5%p 늘린다면 어느 만기에서 옮기는 게 나을까?</summary>
      <p>총수신의 5%인 ${eok(balance*.05)}억 원을 각 만기에서 1년물(4.15%)로 옮기는 세 가지 독립된 예시다. 전환 전 물량이 충분하다고 가정한다.</p>
      <div class="alm-table-wrap" tabindex="0" role="region" aria-label="1년물로 전환할 때의 비용과 차환 부담"><table class="alm-table">
        <caption>연 이자와 30일 필요 원금은 억 원 · 미재예치율 40% 고정</caption>
        <thead><tr><th scope="col">전환 전 만기</th><th scope="col">연 이자 증가</th><th scope="col">필요 원금 감소</th><th scope="col">손익분기 차환금리</th></tr></thead>
        <tbody>${model.conversions.map(row=>`<tr><th scope="row">${row.days}일 (${row.rate.toFixed(2)}%)</th><td>${row.premium.toFixed(1)}</td><td>${eok(row.relief)}</td><td>${row.breakEven.toFixed(2)}%</td></tr>`).join('')}</tbody>
      </table></div>
      <p>연 이자는 현재 금리를 유지할 때의 차이다. 필요 원금은 만기가 고르게 분산된 뒤의 30일 미재예치액이다. 둘은 합산하지 않는다. 손익분기 차환금리는 신규 단기물의 첫 만기 이후 남은 기간에 적용할 평균 금리다. 이보다 높아지면 처음부터 1년물로 조달하는 편이 저렴해진다.</p>
    </details>
    <aside class="alm-note">
      <h3>검토중 · 1년물 목표 비중을 정하기 전에</h3>
      <p>30일 급성위기, 90일 복합위기, 180일 장기경색을 검토 후보로 두고 각 기간에 실제로 현금화할 수 있는 자산을 대조한다. 같은 날 몰리는 만기와 장중 최저 원화 잔액, 1·2년 차 순이자이익과 경제가치 손실을 함께 살핀다.</p>
      <p>날짜별 발행·만기·재예치·중도해지와 실제 적용금리, 가용 원화를 확인해야 허용 범위를 좁힐 수 있다. 어느 안을 채택할지, 6개월 이상이나 1년물의 비중을 얼마로 둘지는 정하지 않았다.</p>
    </aside>
    <nav class="alm-links" aria-label="조달안 관련 자료"><a href="?view=funding-mix#rate-response">만기별 금리 비교</a><a href="#cash-buffer">현금성자산 비중 검토</a><a href="#pension-risk">리스크점검 목록으로</a></nav>
  </section>`;
}

export function bindFundingTest(root,evidence) {
  const model=fundingModel(evidence);
  if(!model) return;
  const roll=root.querySelector('#alm-renewal'), cash=root.querySelector('#alm-cash');
  const sliders=carryInputs.map(([key])=>root.querySelector('#alm-carry-'+key));
  function updateCarry() {
    const values=sliders.map(el=>el.valueAsNumber);
    sliders.forEach((el,i)=>{
      const text=values[i]+carryInputs[i][6];
      root.querySelector('output[for="'+el.id+'"]').value=text;
      el.setAttribute('aria-valuetext',text);
    });
    root.querySelector('#alm-carry-out').innerHTML=carryResults(model,roll.valueAsNumber,...values);
  }
  for (const slider of sliders) slider.addEventListener('input',updateCarry);
  root.querySelector('#alm-month').addEventListener('click',()=>{sliders[1].value=30;updateCarry();});
  root.querySelector('#alm-carry-reset').addEventListener('click',()=>{
    for (const slider of sliders) slider.value=slider.defaultValue;
    updateCarry();
  });
  const refresh=()=>{
    const r=roll.valueAsNumber, c=cash.valueAsNumber;
    root.querySelector('#alm-renewed').value=r+'%';
    root.querySelector('#alm-cash-amount').value=eok(c)+'억 원';
    root.querySelector('#alm-constraint').innerHTML=fundingTest(model,r,c);
    updateCarry();
  };
  refresh();
  roll.addEventListener('input',refresh);
  cash.addEventListener('input',refresh);
  root.querySelector('#alm-defaults').addEventListener('click',()=>{
    roll.value=rollDefault;
    cash.value=cashDefault;
    refresh();
  });
}

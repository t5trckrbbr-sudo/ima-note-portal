import {simulate,defaults} from './ks-stress-model.js';

export const amount=v=>v.toFixed(2)+'조 원';
export const percent=v=>v.toFixed(1)+'%';
const eok=v=>Math.round(Math.abs(v)*10000).toLocaleString('ko-KR')+'억 원';
const diff=v=>Math.abs(v)<.00005 ? '균형' : eok(v)+(v<0?' 부족':' 여유');
const tone=v=>v<-.00005?'ks-deficit':'ks-surplus';
const trials=[
  ['liquid','채권 순현금화율','기존 담보와 매각 할인, 입금 시각을 반영한 비중'],
  ['roll','본사 CP·전단채 차환율','기말 원금 중 재발행으로 마련하는 비중'],
  ['note','수신 순감소 재현율','하루 최대 2.3751조 원을 한 번 적용',300],
  ['call','콜머니 순축소율','기말 2.62조 원의 첫날 순감소 비중'],
  ['margin','추가 현금담보 비율','파생거래 담보가액 5.2162조 원 대비 비중'],
  ['commit','매입·인수확약 이행률','기한을 대조한 거래처 만기액 대비 비중'],
  ['ksfc','증금 할인어음 차환율','첫날 만기 0.20조 원의 연장 비중'],
  ['bond','원화 회사채 차환율','30일 내 만기 0.33조 원 중 대체할 비중'],
  ['cash','현금성자산 가용률','통화와 지급 시각을 감안해 쓸 수 있는 몫'],
  ['extra','기타 확정 순재원','첫날부터 유지되는 금액 · 0~1,000조 원',1000],
  ['loss','부동산금융 순손실률','독립된 자본 시험에만 적용']
];

function control([key,label,help,max=100]){
  const num=key==='extra';
  return `<div class="ks-input">
    <label for="ks-${key}">${label}<output id="ks-out-${key}" for="ks-${key}">${num?amount(defaults[key]):percent(defaults[key])}</output></label>
    <input data-ks="${key}" type="${num?'number':'range'}" id="ks-${key}" value="${defaults[key]}" min="0" max="${max}" step="${num?'any':1}" aria-describedby="ks-help-${key}">
    <small id="ks-help-${key}">${help}</small></div>`;
}

const rows=[
  ['note','발행어음 순감소'],['market','CP·전단채 미차환'],['call','콜머니 순축소'],
  ['other','회사채·증금 미차환'],['margin','파생 추가 담보'],['commit','확약 이행']
];
function bridge(p){
  const totals=[['첫날 수요',p.need,'out'],['가정한 재원',p.available,'in']];
  const max=Math.max(p.need,p.available,.0001);
  return `<figure class="ks-bridge">
    <figcaption>첫날 원화 수요와 재원 <small>가정한 금액 기준</small></figcaption>
    ${totals.map(([name,val,kind])=>`<div><span>${name}</span><div class="ks-scale" aria-hidden="true"><i class="ks-${kind}" style="width:${100*val/max}%"></i></div><b>${amount(val)}</b></div>`).join('')}
  </figure>`;
}

function matrix(p,inputs){
  const combinations=[
    ['발행어음 이탈',p.note],
    ['시장성 조달 차질',p.market+p.other+p.call],
    ['두 충격 동시',p.need-p.margin],
    ['추가 담보까지',p.need]
  ];
  const rates=[20,30,40];
  const funds=rates.map(liquid=>simulate({...inputs,liquid}).periods[0].available);
  return `<h3>어떤 충격이 겹칠 때 부족해지는가?</h3>
    <p>위의 다른 가정은 유지하고 채권 순현금화율만 세 가지로 고정했다. 양수는 여유, 음수는 부족액이다.</p>
    <div class="ks-scroll" tabindex="0" role="region" aria-label="채권 현금화율별 첫날 차액">
      <table class="ks-grid"><caption>첫날 재원에서 현금 수요를 뺀 금액 · 억 원</caption><thead><tr><th scope="col">충격</th>${rates.map(v=>`<th scope="col">${v}%</th>`).join('')}</tr></thead>
      <tbody>${combinations.map(([label,need])=>`<tr><th scope="row">${label}</th>${funds.map(available=>{
        const gap=available-need;
        return `<td class="${tone(gap)}">${signed(gap)}</td>`;
      }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function signed(v){
  const n=Math.round(Math.abs(v)*10000);
  return (n?(v<0?'−':'+'):'')+n.toLocaleString('ko-KR');
}
function timeline(periods){
  const lines=[...rows,['need','누적 수요'],['cash','가용 현금성자산'],['additional','현금 외 필요액'],['threshold','필요 현금화율'],['net','선택 재원 대비 차액']];
  return `<h3>만기가 돌아오면서 필요한 돈은 얼마나 늘어날까?</h3>
    <p>발행어음 순감소, 콜머니 축소와 추가 담보는 첫날 한 번만 반영한다. 이후 CP·전단채와 채권 만기, 확약 이행을 누적한다. 추가 조달과 자산 회수는 입력한 재원 밖에서 자동으로 생기지 않는다.</p>
    <div class="ks-scroll" tabindex="0" role="region" aria-label="기간별 누적 자금 수요">
    <table class="ks-grid ks-ladder"><caption>기말 장부에서 출발한 누적액 · 조 원, 비율 제외</caption>
      <thead><tr><th scope="col">지급 항목</th>${periods.map(p=>`<th scope="col">${p.day}일</th>`).join('')}</tr></thead>
      <tbody>${lines.map(([key,label])=>`<tr class="${key==='need'||key==='net'?'ks-total':''}"><th scope="row">${label}</th>${periods.map(p=>`<td class="${key==='net'?tone(p.net):''}">${key==='threshold'?percent(p[key]):p[key].toFixed(4)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="alm-caption">네 시점은 각각 누적값이다. 열을 합산하지 않는다. 선택한 원화 항목 외의 대출 회수, RP 만기 결제, 외화와 영업 현금흐름은 제외했다. 실제 전사 자금 부족액이나 생존기간으로 읽을 수 없다.</p>`;
}

function results(model,inputs){
  const p=model.periods[0];
  return `<div class="ks-headline">
    <div><span>첫날 재원 대비 차액</span><strong class="${tone(p.net)}">${diff(p.net)}</strong></div>
    <div><span>현금성자산 외 필요액</span><strong>${amount(p.additional)}</strong></div>
    <div><span>필요 채권 순현금화율</span><strong>${percent(p.threshold)}</strong></div>
  </div>
  ${bridge(p)}
  <p class="ks-math">가용 현금성자산 ${amount(p.cash)} + 채권 현금화 ${amount(model.bondPool*inputs.liquid/100)} + 기타 확정 순재원 ${amount(inputs.extra)} = <b>${amount(p.available)}</b></p>
  <p>국채·지방채와 특수채 ${amount(model.bondPool)} 중 <b>${percent(p.threshold)}</b>가 결제 전에 원화로 들어와야 첫날 수요를 충족한다. ${p.threshold>100?'보유분을 모두 활용해도 다른 재원이 필요하다.':'미담보 잔액과 실제 입금 시각은 공개자료로 확인할 수 없다.'}</p>
  <p>다른 조건을 그대로 두면 ${model.minRoll>100?'전단채를 전액 차환해도 첫날 지급에 추가 재원이 필요하다.':`첫날 전단채 차환율은 최소 <b>${percent(model.minRoll)}</b>가 필요하다.`} ${model.maxNote<0?'발행어음 이탈이 없어도 현금이 모자란다.':`현재 가정으로 감당할 수 있는 발행어음 순감소액은 ${amount(model.maxNote)}이다.`}</p>
  ${matrix(p,inputs)}
  ${timeline(model.periods)}
  <aside class="alm-note ks-capital"><h3>별도 시험 · 자산 손실로 자본은 얼마나 줄어들까?</h3>
    <p>부동산금융 약 4.8조 원에서 ${percent(inputs.loss)}를 잃는다고 가정하면 손실은 ${amount(model.capitalLoss)}, 남은 별도 장부자본은 <b>${amount(model.capitalAfter)}</b>이다. 세금과 다른 영업손익은 제외했다. 위의 현금 수요에 이 손실을 더하지 않는다. 규제상 영업 유지 여부도 별도 판단이 필요하다.</p></aside>`;
}

export function effects(model){
  return `<figure class="ks-effects"><figcaption>현재 시험 조건에서 첫날 줄어드는 지급액</figcaption>
    ${[['익일 만기 전단채',model.replacePaper],['콜머니',model.replaceCall],['만기 전 6개월물',0]].map(([label,v])=>`<div><span>${label}</span><div class="ks-scale" aria-hidden="true"><i class="ks-in" style="width:${v*100}%"></i></div><b>${v===0?'0원':eok(v)}</b></div>`).join('')}
    <small>전단채는 미차환율, 콜머니는 순축소율을 각각 1조 원에 곱했다. 다른 자금 수요는 같다고 가정했다.</small></figure>`;
}

export function stressView(){
  return `<p>2026년 9월 30일 별도 잔액에 가상 충격을 한 번 가한다. 실제 10월의 결제 결과를 재현하거나 부도 확률을 추정한 자료가 아니다. 한신평은 당사의 유동성 대응능력을 양호하게 평가했다.</p>
    <div class="ks-inputs">
      <p id="ks-feedback" role="status"></p>
      <div class="ks-controls">${trials.slice(0,4).map(control).join('')}</div>
      <details class="ks-more"><summary>추가 가정 7개 · 증거금, 확약, 현금 가용률, 손실률 등</summary>
        <div class="ks-controls">${trials.slice(4).map(control).join('')}</div>
        <p class="alm-caption">약정대출은 실제 인출 시점과 미사용 한도가 확인된 금액만 기타 확정 순재원에 넣는다. 담보를 두 번 쓰거나 일중대출을 장기 재원으로 잡지 않는다.</p>
      </details>
      <div class="ks-tool"><small>입력값은 이 화면에서만 적용된다.</small><button type="button" class="btn" id="ks-reset">기본 가정 복원</button></div>
    </div>
    <div id="ks-results">${results(simulate(),defaults)}</div>
    <div class="alm-actions"><button class="btn primary" type="button" data-ks-step="4">1년물 대체 효과 보기</button><button class="btn" type="button" data-ks-step="5">공시·산식 확인</button></div>`;
}

export function bindStressView(root){
  const inputs=[...root.querySelectorAll('[data-ks]')];
  const box=root.querySelector('#ks-results'),effect=root.querySelector('#ks-switch');
  const message=root.querySelector('#ks-feedback');
  function update(){
    const params={};
    let valid=true;
    for(const el of inputs){
      const val=el.valueAsNumber,ok=Number.isFinite(val)&&el.validity.valid;
      if(!ok)valid=false;
      el.setAttribute('aria-invalid',String(!ok));
      root.querySelector('#ks-out-'+el.dataset.ks).textContent=!ok?'입력 확인':el.dataset.ks==='extra'?amount(val):percent(val);
      params[el.dataset.ks]=val;
    }
    if(!valid){
      message.className='ks-error';
      message.textContent='기타 확정 순재원에 0~1,000조 원 범위의 숫자를 입력하세요.';
      box.innerHTML='';effect.textContent='지급 시험의 추가 가정을 확인하세요.';return;
    }
    const model=simulate(params);
    box.innerHTML=results(model,params);
    effect.innerHTML=effects(model);
    message.className=tone(model.periods[0].net);
    message.textContent='첫날 '+diff(model.periods[0].net)+' · 필요 현금화율 '+percent(model.periods[0].threshold);
  }
  for(const el of inputs)el.addEventListener('input',update);
  root.querySelector('#ks-reset').addEventListener('click',()=>{
    for(const el of inputs)el.value=defaults[el.dataset.ks];
    update();
  });
  update();
}

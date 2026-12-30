// 2026.12.30 review. Money in 억 원, percentage inputs in percentage points.
// Each case has its own population. No link to live holdings or compensation.
const money = value => Math.abs(value).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2})+'억 원';
const signed = value => (Math.abs(value)<.005?'':value<0?'−':'+')+money(value);
const pct = value => value.toFixed(2)+'%';
const result = (label,value,note,tone='') =>
  `<div><span>${label}</span><strong class="${tone}">${value}</strong><small>${note}</small></div>`;
const tone = value => Math.abs(value)<.005?'':value<0?'alm-more':'alm-less';
const source = (url,label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const sec = 'https://www.sec.gov/Archives/edgar/data/';

export function globalReturns() {
  return `<section class="panel rr-section" data-rr-panel="1" aria-labelledby="alm-bank-return">
    <div class="alm-topic">글로벌 금융기관의 위험조정 수익성 · 2025년 공시</div>
    <h2 id="alm-bank-return">위험을 감수한 대가로 회사에 얼마가 남았나?</h2>
    <p>산탄데르는 기업금융 거래의 최저금리를 정할 때 조달비·운영비·신용비용·자본비용을 반영한다. 기준에 못 미치는 거래는 승인 사유를 기록하고 사후 점검한다. 그룹 전체의 성과는 자본 1원당 수익률과 자본비용을 넘겨 번 금액으로 함께 본다.</p>
    <figure class="alm-example alm-eva">
      <figcaption><b>산탄데르의 조정 연결이익 15,526</b><span>2025년 그룹 전체 · 단위 백만 유로</span></figcaption>
      <div class="alm-earnings" aria-hidden="true"><span>자본비용</span><span>경제이익</span></div>
      <div class="alm-eva-parts"><div>자본비용 <strong>9,366</strong><small>평균 경제자본 78,052 × 12%</small></div><div>경제적 부가가치(EVA) <strong>6,160</strong><small>조정 연결이익에서 자본비용을 차감</small></div></div>
      <p class="alm-take">평균 경제자본에 대한 수익률은 <strong>19.89%</strong>다. 요구수익률 12%를 넘긴 7.89%p에 해당하는 금액이 약 <strong>61.6억 유로</strong>다. 자본비용은 자본 제공자가 기대하는 수익을 금액으로 환산한 값이다.</p>
    </figure>
    <h3>같은 은행의 수익률이 19.89%와 2.44%로 갈리는 이유</h3>
    <dl class="alm-questions">
      <div><dt>경제자본 수익률<br>RoRAC 19.89%</dt><dd>조정 연결이익 15,526 ÷ 평균 경제자본 78,052. 산탄데르는 장기 목표 신용등급 A에 맞춰 신뢰수준 99.95%를 사용하고, 집중 위험·구조적 금리 위험과 분산 효과를 반영해 손실을 감당할 자본을 추정한다.</dd></div>
      <div><dt>위험가중자산 수익률<br>RoRWA 2.44%</dt><dd>연결이익 15,500 ÷ 평균 위험가중자산 634,020. 감독 기준의 위험가중자산을 얼마나 효율적으로 쓰는지 본다. 두 지표는 분자에 쓴 이익도 달라 단순 비교하기 어렵다.</dd></div>
    </dl>
    <p class="alm-caption">${source(sec+'891478/000089147826000030/san-20251231.htm','산탄데르 2025 연차보고서 454~457·500~501쪽')} · 백만 유로 단위 반올림. 그룹 실적과 발행어음 거래별 목표수익률을 구분한다.</p>
    <h3>부문 성과를 어떻게 평가하고 보상에 연결할까?</h3>
    <dl class="alm-questions alm-institutions">
      <div><dt>뱅크오브아메리카<br><small>부문 자본수익률</small></dt><dd>소비자금융 순이익 122.45억 달러를 평균 배분자본 440억 달러로 나누면 <b>27.83%</b>다. 공시값 28%는 예금·대출·카드를 합친 실적이다. 수신만의 성과를 보려면 조달 기여를 분리해야 한다.<br>${source(sec+'70858/000007085826000157/bac-20251231.htm','2025년 10-K 37쪽')}</dd></div>
      <div><dt>JP모건 체이스<br><small>내부 손익 배분</small></dt><dd>2024년 4분기 소비자 예금 FTP 변경으로 소매금융의 순이자이익이 늘었지만 본사에서 전액 상쇄됐다. <b>전사 순이자이익 변화는 0</b>이었다. 부문 평가 때 가격 기준 변경분을 떼어 내야 실제 조달 성과가 보인다.<br>${source(sec+'19617/000162828026008131/jpm-20251231.htm','2025년 10-K 63쪽')}</dd></div>
      <div><dt>싱가포르 DBS<br><small>변동보상 재원</small></dt><dd>총변동보상 재원을 결정할 때 위험조정 자본수익률과 자기자본비용 차감 후 잉여이익의 주주·직원 배분을 고려한다. 수신부서에 적용하는 고정 지급률은 이 공시로 알 수 없다.<br>${source('https://www.dbs.com/annualreports/2025/i/pdf/dbs-ar-2025.pdf#page=35','2025년 연차보고서 66쪽')}</dd></div>
    </dl>
    <aside class="alm-note"><h3>우리 장부에서는 수신·운용·자금부서의 기여를 나눠 본다</h3>
      <p>수신은 대체조달보다 절약한 금액, 운용은 FTP와 예상손실을 뺀 마진, 자금부서는 만기 차이로 얻은 손익에서 재조달·헤지 비용을 반영한 금액으로 평가해 본다.</p>
      <p>도입안 예시의 <b>운용 마진 1,227억 − 조달 역마진 145.25억 + ALM 손익 312.25억 = 1,394억 원</b>이다. 내부 FTP를 상계하면 순이자이익 1,194억 원과 지분 기대수익 200억 원의 합과 같다.</p>
      <p>여기서 예상신용손실 290.24억 원을 빼면 1,103.76억 원이다. ALM 손익을 다시 더하거나 이미 지급금리·운용수익에 반영한 유동성 비용을 또 빼지 않는다. 이 금액은 별도 운영비와 자본비용을 반영하기 전이다.</p>
    </aside>
  </section>`;
}

export function loanReturn(premiumBp,capital) {
  const ftp = 3.10 + premiumBp/100;
  const spread = 6.10-ftp-.45;
  const profit = 1000*(spread-.30)/100;
  const capitalCost = capital*.12;
  return {ftp,spread,profit,capitalCost,raroc:100*profit/capital,economicProfit:profit-capitalCost,
    minRate:ftp+.45+.30+capitalCost/10, maxPremium:(6.1-3.1-.45-.30-capitalCost/10)*100};
}
export function retentionValue(extraBp,retained) {
  const paid=10000*extraBp/10000, avoided=retained*40/10000;
  return {paid,avoided,net:avoided-paid,minimum:paid*10000/40};
}
export function outflowStress(runoff,early) {
  // C21 includes C22. Compare a concentration overlay to a total rate on those accounts.
  const fixed=6545.86+5700*runoff/100+2200*.60;
  function scenario(base) {
    const outflow=fixed+base*early/100;
    return {outflow,coverage:18415/outflow*100,margin:18415-outflow,warning:18415-outflow*1.10,
      threshold:(18415-fixed)/base*100};
  }
  return {overlay:scenario(39000),total:scenario(39000-2200)};
}

const controls = {
  premium:['유동성 프리미엄',0,120,1,45,'bp'],
  capital:['배분자본',50,250,5,120,'억 원'],
  raise:['모든 고객의 인상폭',0,40,1,10,'bp'],
  retained:['금리 인상으로 지킨 평잔',0,10000,100,2000,'억 원'],
  runoff:['비핵심 수시물 유출률',0,100,1,75,'%'],
  early:['일반 중도해지율',0,40,.5,12,'%']
};
function labelValue(key,value) {
  return value.toLocaleString('ko-KR')+controls[key][5];
}
function slider(key) {
  const [label,min,max,step,value]=controls[key];
  return `<label>${label} <output for="alm-${key}">${labelValue(key,value)}</output>
    <input id="alm-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
}
function deal(premium,capital) {
  const v=loanReturn(premium,capital);
  return `<div class="alm-stress">
    ${result('세전 위험조정이익',signed(v.profit),'FTP '+pct(v.ftp)+' · 예상손실과 운영비 차감')}
    ${result('세전 RAROC',pct(v.raroc),'위험조정이익 ÷ 배분자본')}
    ${result('연간 경제이익',signed(v.economicProfit),'자본비용 '+money(v.capitalCost)+' 차감',tone(v.economicProfit))}
    </div>
    <p class="alm-take">경제이익이 0이 되는 대출금리는 <strong>${pct(v.minRate)}</strong>다. 대출금리 6.10%를 유지할 때 ${v.maxPremium<-.001?'가산금리가 0이어도 요구수익률에 못 미친다.':'감당할 수 있는 유동성 프리미엄은 최대 <strong>'+Math.round(v.maxPremium)+'bp</strong>다.'} 이는 거래의 가격 여유를 뜻한다. 실제 유동성 원가는 별도로 확인해야 한다.</p>`;
}
function retention(raise,retained) {
  const v=retentionValue(raise,retained);
  return `<div class="alm-stress">
    ${result('추가 지급이자',money(v.paid),'인상 후 평잔 1조 원 전체')}
    ${result('절감한 대체조달비',money(v.avoided),'추가 잔류 평잔 × 40bp')}
    ${result('전사 연간 이익 변화',signed(v.net),'대체조달비 절감액 − 추가 이자',tone(v.net))}
    </div><p class="alm-take">추가 지급이자를 회수하려면 금리 인상 덕분에 남은 연평잔이 <strong>${v.minimum.toLocaleString('ko-KR')}억 원</strong> 이상이어야 한다.</p>`;
}
function reverse(runoff,early) {
  const {overlay,total}=outflowStress(runoff,early);
  const row=(label,get)=>`<tr><th scope="row">${label}</th>${[overlay,total].map(s=>`<td>${get(s)}</td>`).join('')}</tr>`;
  const status=s=>s.margin<0?'100% 미달':s.warning<0?'경보선 미달':'경보선 이상';
  return `<div class="alm-table-wrap"><table class="alm-table alm-compact">
    <caption>30일 복합위기 · 상위 법인 10곳의 인출률 해석에 따른 차이</caption>
    <thead><tr><th scope="col">구분</th><th scope="col">60% 추가</th><th scope="col">총 60%</th></tr></thead>
    <tbody>${row('커버리지',s=>'<b>'+pct(s.coverage)+'</b>')}
      ${row('100% 대비',s=>signed(s.margin))}${row('110% 대비',s=>signed(s.warning))}
      ${row('판정',s=>'<b class="'+(s.warning<0?'alm-more':'alm-less')+'">'+status(s)+'</b>')}
    </tbody></table></div>
    <p>원안대로 60%를 추가하면, 수시물 유출률 ${runoff}%에서 일반 중도해지율이 <strong>${pct(overlay.threshold)}</strong>에 이를 때 100% 하한에 닿는다. 두 해석의 유출액 차이는 ${money(overlay.outflow-total.outflow)}이다.</p>`;
}
const cases = {deal:[deal,'premium','capital'],retention:[retention,'raise','retained'],reverse:[reverse,'runoff','early']};
function experiment(key) {
  const [draw,x,y]=cases[key];
  return `<div data-alm-trial="${key}">
    <div class="alm-controls">${slider(x)}${slider(y)}</div>
    <div class="alm-live" aria-live="polite" aria-atomic="true">${draw(controls[x][4],controls[y][4])}</div>
    <div class="alm-actions">${key==='reverse'?'<button type="button" class="btn" data-joint>동시 충격 적용 (90%·14%)</button>':''}
      <button type="button" class="btn" data-restore>기본 가정으로 복원</button></div>
    </div>`;
}
export function bindReturnTests(root) {
  for(const block of root.querySelectorAll('[data-alm-trial]')) {
    const [draw,x,y]=cases[block.dataset.almTrial];
    const fields=[x,y].map(key=>block.querySelector('#alm-'+key));
    function refresh() {
      const values=fields.map(field=>field.valueAsNumber);
      [x,y].forEach((key,i)=>{
        const text=labelValue(key,values[i]);
        block.querySelector('output[for="alm-'+key+'"]').value=text;
        fields[i].setAttribute('aria-valuetext',text);
      });
      block.querySelector('.alm-live').innerHTML=draw(...values);
    }
    block.addEventListener('input',refresh);
    block.querySelector('[data-restore]').addEventListener('click',()=>{
      for(const field of fields) field.value=field.defaultValue;
      refresh();
    });
    block.querySelector('[data-joint]')?.addEventListener('click',()=>{
      fields[0].value=90;
      fields[1].value=14;
      refresh();
    });
    refresh();
  }
}

export function returnTests() {
  return `<section class="panel rr-section" data-rr-panel="2" aria-labelledby="alm-returns">
    <div class="alm-topic">거래와 수신의 손익 · 2026.12.30 가정별 계산</div>
    <h2 id="alm-returns">대출은 자본비용을 넘기고, 수신은 대체조달비를 줄일까?</h2>
    <p>실제 조달비와 예상손실은 거래 자료로 추정한다. 회사는 어느 정도의 위기를 견딜지, 위험에 대비해 자본을 얼마나 배분할지, 그 자본에 얼마의 수익을 요구할지 정한다. 기준을 바꿀 때는 실제 차환비와 헤지비, 고객 잔류율이 예상과 맞았는지 확인한다.</p>
    <div class="alm-example">
      <h3>운용 부문 · 3년 변동금리 대출 1,000억 원</h3>
      <p>도입안의 대출금리 6.10%에서 FTP 3.55%(기준금리 3.10% + 45bp)와 예상손실률 0.45%를 빼면 2.10%가 남는다. 첫 1년간 금리와 잔액을 고정하고, 미반영 운영비 0.30%와 배분자본 120억 원, 세전 요구수익률 12%를 추가로 가정했다.</p>
      ${experiment('deal')}
      <details class="alm-sources"><summary>위험조정 자본수익률(RAROC)과 금리 하한 계산</summary>
        <p>예상손실률은 부도확률 1% × 부도 시 손실률 45%다. 기본값에서 이자 61억 원에서 자금비용 35.5억 원, 예상손실 4.5억 원, 운영비 3억 원을 차감한다. 세전 RAROC는 18억 ÷ 120억 = 15%다. 경제이익은 18억 − 120억 × 12% = 3.6억 원이다. 원금 전액에 FTP를 매겼고 자본 운용수익은 제외했다.</p>
        <p>요구수익률을 충족하는 금리 하한은 FTP + 예상손실률 + 운영비율 + 연간 자본비용 ÷ 대출원금이다. 12%는 앞서 본 산탄데르와 수치만 같은 설명용 가정이다. 당사의 요구수익률은 별도 검토가 필요하다.</p>
        <p>이 대출은 90일마다 금리를 조정해도 원금은 3년간 묶인다. ${source('https://www.federalreserve.gov/supervisionreg/srletters/sr1603a1.pdf#page=6','미국 감독기관 공동 지침 6쪽')}처럼 금리 재설정 주기와 유동성 확보 기간을 구분해 볼 수 있다. 1년물 조달 후 두 차례 차환 비용과 3년 선순위채 가산금리를 대조해 45bp를 검증한다.</p>
      </details>
    </div>
    <aside class="alm-note">
      <h3>가격을 받아도 편입이 어려운 이유</h3>
      <p>같은 거래에 현금성 자산을 쓰면 저유동성 자산(L4) 비중은 <b>54.96%에서 56.49%</b>로 높아진다. 편입 전부터 예시 한도 45%를 넘었다. 30일 복합위기 커버리지도 109.48%에서 103.71%로 낮아진다. 이 장부 수치는 위의 가격 조정과 무관하게 고정했다.</p>
    </aside>
    <div class="alm-example">
      <h3>수신 부문 · 1조 원 전체에 금리를 더 준다면</h3>
      <p>금리 인상 후 연평잔은 1조 원이다. 올리지 않았다면 이탈했을 금액만 기존 고객금리보다 40bp 비싸게 대체 조달한다고 가정한다. 기존에 남았을 고객에게도 인상분을 지급한다.</p>
      ${experiment('retention')}
    </div>
    <p>금리 인상 전후의 총잔액만 보면 시장 전체의 자금 이동까지 영업 성과로 잡힐 수 있다. 만기·고객군·규모가 비슷한 집단의 30·90·180일 평잔을 대조하고 사내 상품 간 이동을 제외한다.</p>
    <p>${source(sec+'312069/000031206926000004/bcs-20251231.htm','바클레이즈 2025 연차보고서 331쪽')}에 따르면 예금 잔액의 안정성을 확인한 뒤 구조적 헤지의 평균 듀레이션을 약 3년에서 3.5년으로 늘렸다. 이 기간은 예금과 자본 등에 대한 금리 위험을 헤지한 기간이다. 고객이 돈을 인출하지 않겠다고 약속한 기간과 구분한다.</p>
    <p class="alm-caption">첫 사례는 도입안 v2 12쪽과 예시 장부의 신규자산점검을 활용했다. 두 번째는 독립된 가상 수신 사례다. 실제 고객별 성과와 지급 기준은 검토중이다.</p>
  </section>`;
}

export function reverseTest() {
  return `<section class="panel rr-section" data-rr-panel="7" aria-labelledby="alm-reverse">
    <div class="alm-topic">유동성 역스트레스 · 2026.11.30 예시 장부</div>
    <h2 id="alm-reverse">어떤 이탈이 겹치면 30일 지급 여력이 부족해질까?</h2>
    <p>복합위기 가용액 18,415억 원을 30일 순유출 16,820.86억 원으로 나누면 <b>109.48%</b>다. 100% 하한까지는 1,594.14억 원의 여유가 있고 110% 경보선을 맞추려면 87.95억 원이 더 필요하다. 둘 다 도입안의 내부 기준이다.</p>
    <div class="alm-example">
      <h3>상위 법인 인출률 60%를 두 가지로 읽으면</h3>
      <p>일반 중도해지 대상 39,000억 원에는 상위 10개 법인 2,200억 원이 포함된다. 원안처럼 60%를 더하면 기본 해지율 12%를 합쳐 이들 법인의 유출률은 72%다. 60%가 총유출률이라면 이들 잔액을 일반 해지 대상에서 뺀다.</p>
      ${experiment('reverse')}
    </div>
    <p>비핵심 수시물 유출률 90%와 일반 중도해지율 14%를 함께 적용하면 원안은 <b>99.78%</b>로 하한에 40.86억 원이 부족하다. 60%를 총유출률로 해석하면 <b>101.47%</b>로 267.14억 원이 남는다. 가정의 의미를 확인할 때까지 두 결과를 함께 본다.</p>
    <details class="alm-sources"><summary>계산 근거와 장중 지급 점검</summary>
      <p>단위는 억 원이다. 원안의 순유출액은 기타 유출 6,545.86 + 비핵심 수시물 5,700 × 유출률 + 약정·적립식 39,000 × 중도해지율 + 상위 법인 2,200 × 60%다. 두 번째 방식에서는 39,000 대신 36,800을 쓴다. 100%·110% 대비 여유액은 가용액에서 순유출액의 1배·1.1배를 각각 차감한 값이다.</p>
      <p>내부 커버리지는 은행 LCR이나 단기금융업무의 법정 1·3개월 비율과 구분한다. 원안의 생존기간 76일은 30일까지 L3 매각분 3,600억 원도 포함해 계산했다. 해당 매각액은 위 30일 비율의 분자에 포함하지 않는다. 장중에는 결제 시각까지 원화로 바꿀 수 있는 금액을 따로 확인한다.</p>
      <p>도입안 7쪽 및 Book ALM Tool v2 유동성 C19·C21·C22, 103~116행. 가용액과 기타 유출은 고정했다. 두 해석은 산식의 민감도이며 실제 인출 확률을 추정한 값은 아니다.</p>
    </details>
    <details class="alm-sources"><summary>최근 연구에서 확인한 세 가지 쟁점</summary>
      <p>${source('https://doi.org/10.1111/jofi.70034','Drechsler 외 · Journal of Finance, 2026')}의 모형에서는 저원가 예금 기반의 가치가 금리와 함께 높아져 대량 인출 때 잃는 가치도 커진다. 자산 만기를 줄일 때 금리 하락 위험도 점검한다.</p>
      <p>${source('https://doi.org/10.3390/ijfs14120367','Ibrahim·Hassan · IJFS, 2026.12')}의 미국 은행 연구에서 2022~2023년 예금 변동을 예측할 때 최근 금리 베타를 추가한 제곱오차 개선은 0.2%로 유의하지 않았다. 지급금리 반응과 잔류율을 구분한다.</p>
      <p>${source('https://www.federalreserve.gov/econres/feds/files/2026051pap.pdf','Darst 외 · 연준 연구보고서 2026-051')}는 2020년 3월 미국 은행의 LCR 하한 대비 여유와 기업의 약정 인출 대응 사이의 연관성을 확인했다. 효과는 일시적이었다. 은행 연구의 유출률을 발행어음에 그대로 적용하지 않는다.</p>
    </details>
    <aside class="alm-note"><h3>검토중 · 실제 조달 의사결정에 앞서</h3>
      <p>고객별 중복 집계 여부와 만기일별 재예치·해지 이력, 실제 조달금리와 장중 지급 여력을 검증한다. 위기에도 한도를 지키는 대안들 사이에서 전사 경제이익을 비교한다. 1년물 비중과 FTP 가산폭은 아직 정하지 않았다.</p>
    </aside>
    <nav class="alm-links" aria-label="유동성 관련 안건"><a href="#cash-buffer">현금성자산 비중 검토</a><a href="#pension-risk">리스크점검 목록으로</a></nav>
  </section>`;
}

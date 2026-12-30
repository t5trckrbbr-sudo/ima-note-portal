import {reportNavigation, bindReportNavigation} from './report-navigation.js';
import {riskByline, reviewStatus} from './risk-byline.js';

import {almCrisisSummary} from './dealer-risk.js';
import {liquidityReview} from './note-alm-liquidity.js';
import {globalLimits} from './note-alm-limits.js';
import {fundingScenarios, bindFundingTest} from './note-alm-simulation.js';
import {globalReturns,returnTests,reverseTest,bindReturnTests} from './note-alm-returns.js';

const steps = ['성과급과 FTP', '글로벌 수익성', '거래·수신 손익', '1년물과 차환', '한은·9사 비교', '당사 지급 시험', '글로벌 한도', '조달만기 비교', '역스트레스'];
const amount = n => n.toLocaleString('ko-KR') + '억';
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(2) + '억 원';

// Amounts in 억 원. The two stresses are independent of each other.
export function compareTerms(shockBp, renewalPct) {
  const balance = 1000, daysEarlier = 240 - 50, spreadBp = 335 - 310;
  const annualSaving = balance * spreadBp / 10000;
  return {
    annualSaving,
    incomeChange: annualSaving - balance * shockBp / 10000 * daysEarlier / 365,
    extraOutflow: balance * (100 - renewalPct) / 100
  };
}

function incomeRow(label, before, bonus) {
  const retained = before - bonus;
  return `<div class="alm-bar">
    <div><b>${label}</b><span>차감 전 ${amount(before)} 원</span></div>
    <div class="alm-track" aria-hidden="true"><i style="width:${retained/10}%"></i><i style="width:${bonus/10}%"></i></div>
    <div class="alm-split"><span>회사 귀속 <b>${amount(retained)} 원</b></span><span>성과급 <b>${amount(bonus)} 원</b></span></div>
  </div>`;
}

function incentives() {
  return `<section class="panel rr-section" data-rr-panel="0" aria-labelledby="alm-ftp">
    <div class="alm-topic">성과 귀속과 회사 이익</div>
    <h2 id="alm-ftp">영업부서의 성과급을 줄이는 것 외에, ALM으로 회사가 얻는 것은 무엇인가?</h2>
    <p>내부이전금리(FTP)를 높이면 자산을 운용한 부서의 평가이익은 줄고 자금을 공급한 쪽의 평가이익은 늘어난다. 거래와 보상이 그대로면 내부에서 주고받은 금액은 전사 손익에서 상쇄된다. 유동성 프리미엄을 부과해도 위기 때 쓸 현금이 저절로 쌓이지는 않는다.</p>
    <figure class="alm-example">
      <figcaption><b>성과급 차감 전 이익이 줄어도 회사에 더 남는 경우</b><span>가상 비교 · 세전, 기타 비용 동일</span></figcaption>
      ${incomeRow('기존', 1000, 200)}
      ${incomeRow('위험을 줄인 경우', 900, 70)}
      <p class="alm-take">차감 전 이익은 100억 원 줄고 성과급은 130억 원 줄어, 회사에는 <strong>30억 원이 더 남는다.</strong></p>
    </figure>
    <p>위험까지 낮아진다면 회사에는 매력적인 선택일 수 있다. 다만 같은 영업 규모에서 보상 기준만 바꿔도 얻을 수 있는 효과는 얼마인가? 포기한 우량 거래와 인력 이탈이 장기 수익에 미칠 영향까지 따지면 어떤 선택이 나은가?</p>

    <h3>무엇이 달라졌는지 세 단계로 나눠 본다</h3>
    <dl class="alm-questions">
      <div><dt>손익 배분</dt><dd>같은 거래에 FTP만 바꿔 적용한다. 회사의 인가·신용도·판매망과 만기 차이에서 생긴 이익을, 현업이 같은 위험에서 조달비를 낮추거나 운용수익을 높인 기여와 어떻게 구분할까?</dd></div>
      <div><dt>성과급 지급</dt><dd>발행어음의 이자이익에 성과급을 지급해야 할까? 지급한다면 수수료 기반 IB와 같은 비율이 적절할까? 목표 달성도, 위험조정 초과이익, 손실이 드러날 때까지 지급을 미루는 방식에 따라 회사와 현업에 얼마가 남을까?</dd></div>
      <div><dt>실제 위험 관리</dt><dd>FTP를 반영해 바뀐 거래 승인, 조달, 현금 보유, 헤지 내역을 찾는다. 줄어든 위기 손실과 늘어난 지급 여력은 추가 비용과 놓친 수익을 감수할 만큼 큰가?</dd></div>
    </dl>
    <aside class="alm-note">
      <h3>3년물 FTP의 유동성 프리미엄 45bp는 적절한가?</h3>
      <p>발행어음은 최장 1년이다. 3년 자산의 내부금리를 정할 때 도입안의 가상 모형은 <b>3년 시장금리 3.10% + 0.45%p = 3.55%</b>를 썼다. 45bp는 검증이 필요한 입력값이다.</p>
      <p>실제로 3년간 차환하면 드는 비용을 추정하고, 비상조달 한도 수수료와 현금 보유 기회비용을 대조한다. 금리 헤지 비용이나 이미 기준금리에 포함된 비용을 두 번 더하지 않았는지도 확인한다.</p>
    </aside>
    <details class="alm-sources"><summary>글로벌 은행의 성과급과 비교할 때 주의할 점</summary>
      <p>도이체방크의 2025년 고정급 대비 연말 성과급 부여액은 기업금융 24.3%, 개인·자산관리 18.3%, 투자은행 87.7%였다. 부문 전체 합계로 계산했고, 투자은행에는 채권·외환 영업도 포함된다. 같은 직급의 수신·여신과 수수료 자문 업무 사이의 격차는 이 표만으로 판단하기 어렵다.</p>
      <p>RBC는 일반 사업부문장에게 목표 성과급과 평가 가중치를 적용한다. 자본시장 부문은 조달비용·신용손실충당금 등을 반영한 이익으로 보상 재원을 정하고 위험을 점검한다. 부문장 사례를 직원 개인의 지급률로 적용할 수는 없다.</p>
      <p><a href="https://www.sec.gov/Archives/edgar/data/1159508/000115950826000017/db-20251231.htm#i855154154c144de390f93e0279cb97ea_2335" target="_blank" rel="noopener">Deutsche Bank 2025 연차보고서 27·400쪽</a> · <a href="https://www.sec.gov/Archives/edgar/data/1000275/000119312526093323/d13046dex991.htm" target="_blank" rel="noopener">RBC 2026 보상공시 68·72쪽</a></p>
    </details>
  </section>`;
}

function stressResults(bp, renewal) {
  const {annualSaving, incomeChange, extraOutflow} = compareTerms(bp, renewal);
  return `<div><span>평시 연환산 이익</span><strong>${signed(annualSaving)}</strong><small>조달비 25bp 절감</small></div>
    <div><span>금리 상승 시 1년 이익</span><strong>${signed(incomeChange)}</strong><small>금리 +${bp}bp · 평시 절감 포함</small></div>
    <div><span>90일 내 추가 순유출</span><strong>${amount(extraOutflow)} 원</strong><small>재예치율 ${renewal}% · 별도 유출 시험</small></div>`;
}

function maturity() {
  return `<section class="panel rr-section" data-rr-panel="3" aria-labelledby="alm-term">
    <div class="alm-topic">조달비용과 유동성</div>
    <h2 id="alm-term">1년물 비중을 늘리면 추가 조달비용만큼 위험이 줄어드는가?</h2>
    <p>3년 고정금리 자산을 1년물로 조달하면 3개월물보다 금리를 다시 정하는 횟수는 줄지만, 원금 회수 전 두 차례 차환이 필요하다. 금리가 내리거나 자산이 조기 상환되면 높은 금리로 조달한 자금이 남을 수 있다. 같은 날 만기가 몰리면 한 번에 다시 구해야 할 돈도 커진다.</p>
    <p>가령 10조 원을 1년 내내 20bp 더 비싸게 조달하면 이자비용이 200억 원 늘어난다. 이 비용을 내면 위기 때 얼마의 손실을 피할 수 있을까?</p>
    <div class="alm-example">
      <h3>반대로 1년물 중 1,000억 원을 3개월물로 옮겨 보면?</h3>
      <p>가상 모형에서 운용자산과 총조달액을 고정하고, 잔존 240일인 1년물(3.35%)을 잔존 50일인 3개월물(3.10%)로 바꾼다. 아래 값은 기존 1년물을 유지할 때와의 차이다.</p>
      <div class="alm-controls">
        <label>시장금리 상승폭 <output for="alm-shock" id="alm-bp">100bp</output>
          <input id="alm-shock" type="range" min="0" max="200" step="1" value="100"></label>
        <label>만기 재예치율 <output for="alm-roll" id="alm-pct">60%</output>
          <input id="alm-roll" type="range" min="0" max="100" step="5" value="60"></label>
      </div>
      <div class="alm-stress" aria-live="polite" aria-atomic="true">${stressResults(100,60)}</div>
      <p class="alm-take">금리를 190일 먼저 다시 정한다. 이 가정에서는 시장금리가 약 <strong>48bp</strong> 오르면 조달비 절감 효과가 사라진다. 30일 안에는 두 만기 모두 돌아오지 않아도 90일 안에 필요한 자금은 달라진다.</p>
      <details class="alm-sources"><summary>비교 산식과 한계</summary>
        <p>1bp는 0.01%p다. 금리가 한 번에 같은 폭으로 오르고 전액 조달금리에 반영된다고 가정한다. 1년 순이자이익 차이 = 1,000억 원 × (25bp − 금리 상승폭 × 190/365). 손익분기 상승폭은 25 × 365 ÷ 190 ≈ 48bp다.</p>
        <p>90일 내 추가 순유출 = 1,000억 원 × (1 − 재예치율). 금리와 인출은 별도 시험이다. 순유출은 다시 확보할 원금이므로 이자 손실과 합산하지 않는다. 실제 신규 발행금리, 반복 차환, 대체 조달비용, 중도해지 차이는 반영하지 않았다.</p>
      </details>
    </div>
    <details class="alm-sources"><summary>도입안 전체 장부에서 발행어음만 50bp 더 지급하면?</summary>
      <p>도입안 5쪽과 예시 장부의 기준 순이자이익은 연 1,194억 원이다. 시장금리가 전반적으로 100bp 오르면 1년 순이자이익은 161.09억 원 줄지만, 시장금리가 그대로인 채 발행어음만 50bp 더 주면 209.46억 원 줄어든다. 운용금리는 오르지 않고 조달비만 늘기 때문이다.</p>
      <p>전 구간 200bp 상승 시 자기자본 경제가치(EVE)는 608.50억 원 줄어든다. 예시 배분자본 4,000억 원의 15.21%로, 15% 감소 한도를 8.50억 원 초과한다. 이 세 충격은 독립된 시험이다. 앞의 1,000억 원 전환 사례와 합산하지 않는다.</p>
    </details>
    <h3>1년물 확대와 비교할 대안</h3>
    <dl class="alm-questions">
      <div><dt>1년물 일부를 <br>60~90일물로</dt><dd>만기일을 나눠 조달할 때 절감하는 이자와 늘어나는 차환 부담을 비교한다. 단기금리만 뛰거나 경쟁사 특판으로 발행금리만 오를 때도 절감 효과가 남을까?</dd></div>
      <div><dt>수시물 일부를 <br>90일물로</dt><dd>고시금리가 같다면 이자 절감액은 0이다. 수시물 중 꾸준히 남는 잔액과 약정형의 중도해지·만기 미갱신을 반영해도 고객의 인출일을 더 잘 예측할 수 있을까?</dd></div>
      <div><dt>다른 위험관리 수단</dt><dd>같은 비용으로 원화 현금, 비상조달 한도, 운용자산 만기 조정에 투자하면 어떨까? 금리스왑으로 줄일 수 있는 이자 변동과 만기일에 실제로 필요한 원금을 따로 본다.</dd></div>
    </dl>
    <aside class="alm-note">
      <h3>어느 정도의 만기 차이를 감수할 수 있을까?</h3>
      <p>같은 자산과 고객군에 대해 연간 총조달비용, 금리 충격에 따른 1년 순이자이익 변화(ΔNII)와 자산·부채 순현재가치 변화(ΔEVE)를 함께 비교한다. 유동성은 장중 최저 원화 잔액과 7·30·90·180일 최대 자금 부족액으로 확인한다.</p>
      <p>기존 현금성자산 안건의 원화 10% 잠정 유지와 60~90일물 분산은 함께 검증할 제안이다. 적정 조달 비중은 아직 정하지 않았다.</p>
    </aside>
    <nav class="alm-links" aria-label="관련 리스크점검 자료">
      <a href="#cash-buffer">현금성자산 비중 검토</a>
      <a href="?view=funding-mix#rate-response">만기별 조달비용</a>
      <a href="?view=daily-outflow#rate-response">일별 인출 대응</a>
      <a href="#pension-risk">리스크점검 목록으로</a>
    </nav>
  </section>`;
}

export function renderNoteAlm(evidence) {
  return `<div class="rr-page alm-report" id="note-alm-report">
    <header class="rr-hero">
      <div class="rr-hero-eyebrow">리스크점검 · 자산부채관리</div>
      <div class="alm-title"><h1>발행어음 ALM · FTP와 조달만기</h1>${reviewStatus}</div>
      ${riskByline('note-alm')}
      <p>짧게 조달해 길게 운용할 때 생기는 이익을 누구의 성과로 볼까? 그 이익을 얻기 위해 어느 정도의 만기 차이를 감수할 수 있을까? 수신·운용·자금부서의 기여를 나눠 비용을 한 번씩 반영하고, 위기 때 지급 여력을 지키면서 회사에 얼마가 남는지 비교한다.</p>
      <p class="alm-update"><time datetime="2026-12-30">2026.12.30 추가 검토</time> 글로벌 은행의 위험조정 수익성과 당사 조달·운용 시뮬레이션, 한은 스트레스 테스트와 9개사 단기조달 비교, 당사 위기 시나리오와 1년물 대체 효과</p>
    </header>
    ${reportNavigation(steps)}
    ${incentives()}
    ${globalReturns()}
    ${returnTests()}
    ${maturity()}
    ${liquidityReview()}
    ${almCrisisSummary()}
    ${globalLimits()}
    ${fundingScenarios(evidence)}
    ${reverseTest()}
    <footer>검토 근거 · 2026.12.03 「발행어음 ALM 체계 도입(안)」 v2의 관리 목적·금리 위험·FTP 손익 구분, 「Book ALM Tool」 v2(2026.11.30 기준) 가정 I23~I25, 부채 8·10행 및 수익성규제 C4~C16과 신규자산점검. 당사 성과급과 만기 변경 예시는 가정에 따른 계산이다. 해외 공시의 기준과 실적은 기관별 원문을 연결했다. 당사 보상·조달 정책은 검토중이다.</footer>
  </div>`;
}

export function bindNoteAlm(evidence) {
  const root = document.getElementById('note-alm-report');
  const nav = bindReportNavigation(root);
  for(const heading of root.querySelectorAll('#alm-liquidity, #alm-crisis, #alm-mix, #alm-reverse')){
    heading.addEventListener('ima:show-report-view',()=>{
      nav.syncView(Number(heading.closest('[data-rr-panel]').dataset.rrPanel));
    });
  }
  for(const button of root.querySelectorAll('[data-ac-jump]')){
    const target=root.querySelector('#'+button.dataset.acJump);
    if(!target){button.hidden=true;continue;}
    button.addEventListener('click',()=>{
      nav.syncView(Number(target.closest('[data-rr-panel]').dataset.rrPanel));
      target.tabIndex=-1;
      target.focus({preventScroll:true});
    });
  }
  bindFundingTest(root,evidence);
  bindReturnTests(root);
  const shock = root.querySelector('#alm-shock');
  const roll = root.querySelector('#alm-roll');
  function refresh() {
    const bp = shock.valueAsNumber, pct = roll.valueAsNumber;
    root.querySelector('#alm-bp').value = bp + 'bp';
    root.querySelector('#alm-pct').value = pct + '%';
    root.querySelector('[aria-labelledby="alm-term"] .alm-stress').innerHTML = stressResults(bp,pct);
  }
  shock.addEventListener('input',refresh);
  roll.addEventListener('input',refresh);
  refresh();
  return nav.cleanup;
}

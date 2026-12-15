import {riskByline} from './risk-byline.js';
// The prior quarter's combined funding balance sets the obligation for the next quarter.
export function renderVenturePlan(D) {
  const rate = D.opportunityCostAssumptions.newFundingMandatePct;
  const relief = (10000 * rate / 100).toLocaleString('ko-KR');
  const source = D.ventureFundingEvidence.sources.고시;
  return `<article id="venture-plan-report" class="vp-brief" aria-labelledby="vp-title">
    <header class="vp-bar">
      <a class="btn" href="#pension-risk">리스크점검 목록으로</a>
      <div><a href="./venture-plan-2027.pdf" target="_blank" rel="noopener">한 장 요약 PDF</a>
        <a href="./venture-plan-2027.pptx" download>편집용 PPT</a></div>
    </header>
    <section class="vp-paper">
      <div class="rr-hero">
        <div class="rr-hero-eyebrow">2027년 리스크점검 · 모험자본</div>
        <h1 id="vp-title">왜 분기 말에만 수신 속도를 조절할까?</h1>
        ${riskByline('venture-sourcing')}
      </div>
      <p class="vp-lead">모험자본 의무액은 <strong>직전 분기 말 발행어음·IMA 합산 잔액</strong>으로 정해집니다. 분기 말에 들어온 자금이 다음 분기 초에 빠져도 그 분기의 의무액은 줄지 않습니다.</p>
      <figure class="vp-effect">
        <div class="vp-eq">
          <div><span>예시 · 3월 말 계획 대비</span><strong>1조 원 축소</strong></div>
          <div class="vp-rate"><span>2027년 의무비율</span><strong>× ${rate}%</strong></div>
          <div><span>2분기 모험자본 여유</span><strong>${relief}억 원 확보</strong></div>
        </div>
        <figcaption>모험자본 인정잔액이 같으면 의무액이 줄어든 만큼 여유가 생깁니다.</figcaption>
      </figure>
      <h2>현업 협의안</h2>
      <div class="vp-proposal">
        <section>
          <span>리스크관리 제안</span>
          <h3>원화 현금 보유 부담 완화</h3>
          <p>당일 지급 여력과 총 완충 규모를 유지하는 조건으로 원화 현금성자산 일부를 적격 외화국채로 대체할 수 있도록 제안합니다.</p>
          <a href="?view=cash-buffer#rate-response" data-loan-jump>현금성자산 인정 기준 보기</a>
        </section>
        <section>
          <span>현업에 요청</span>
          <h3>분기 말 신규 수신만 조정</h3>
          <p>평소 모집과 만기 차환은 유지합니다. 분기 말에는 모험자본 여유를 보고 신규 특판과 IMA 추가 회차의 납입 일정을 조정합니다.</p>
        </section>
      </div>
      <div class="vp-ref"><span>산정 근거</span>
        <a href="?q=제4-102조의10#regulations" data-reg-jump>금융투자업규정 제4-102조의10</a>
        <a href="${source}" target="_blank" rel="noopener noreferrer">금융위 고시 제2025-35호 부칙 제3조</a>
      </div>
    </section>
  </article>`;
}

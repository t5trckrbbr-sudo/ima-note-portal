const passages = [
  "증권업 수신 비즈니스 확대 + 모험자본 등 자금흐름 강제",
  "부동산 관련 비즈니스는 성장 미진하겠으나, 증권업의 본질 중 하나가 자본시장과 관련한 서비스 제공임을 고려해보면 Fee 비즈니스 중심으로 증권업 수혜가 예상됨",
  "다만, 유동성의 물줄기가 AI, 국내 기업, 인프라로 집중 유도되는 상황에서 양질의 투자건 상대적 감소로 인한 경쟁 심화, 자산군 집중화, 자산 증가&위험선호 강화 고려시 운용비즈니스 차원에서는 외형 확대, 수익성 저하가 발생할 개연성 있음. 또한 증권사간 규모에 따른 양극화는 더욱 심화될 것으로 예상되며, 은행들의 부동산 담보대출 RWA 강화 등 영향으로 은행지주 산하 증권사들 부진 지속될 가능성 높아보임",
  "이와 더불어, 자산 부채 만기 불일치에 따른 위험이 향후 증대될 가능성이 있어 관리도 필요. 특히 향후 몇년간 유지될 저금리 시기에 장기조달 활성화 필요성 있음",
  "그룹차원에서도 유의미한 수준의 ROE하락을 경험하기 전까지는 증권에서 나오는 수익을 배당 혹은 타 업종 인수 대신 증권에 지속적으로 재투자하면서 외형성장을 도모할 것으로 예상됨. 즉 회사는 당분간 전력질주 할 것이고, 리스크관리부문에는 보호장비와 더불어 속도 조절 시기 적중이 요구될 것으로 보임",
  "기술의 발전 역시 새로운 질서 정립을 자극하고 있음.  인류는 그간의 기술 발전과 궤를 달리하는 수준의 생산성 향상이 기대되는 AI 개발의 초입단계에 도달하였음.  막대한 투자가 필요하긴 하나, 인건비/고령화 등 주요 선진국들이 봉착한 문제를 쌓아온 자본으로 해결할 수 있다는 점에서 더욱 매력적인 이 기술은 이미, 앞서 언급한 미국의 리쇼어링 전략과 함께 막대한  미국/중국 내 신규 투자를 견인하고 있으며, 중장기적으로는 인간 노동을 대체함으로써 산업&사회구조 변화와 기술패권국/비패권국 양극화 유발할 것으로 판단됨",
  "결론적으로,  1) 글로벌 밸류체인의 해체, 2) 세계질서에서 기업중심 경제논리↓, 국가중심 정치/군사 논리↑, 3) AI를 필두로 한 기술 경쟁이 새로운 질서로 자리 잡음",
  "경제성장 관점에서 정부는 기존 한국의 자원배분 구조가 비효율적이라는 판단하에 자금의 흐름을 민간자금을 부동산에서 자본시장으로, 거기에 비교적 여유로운 정부 부채를 적극적으로 늘리는 가운데, 자본의 방향을 AI 등 핵심 산업으로 정부가 직접 유도하는 구조개혁을 시도하는 것으로 보임",
  "적극적으로 운용비즈니스를 확대해왔다는 점, 리테일, 영업 역량 모두 업계 최고수준이라는 점 고려할 때 당사가 증권업 중 가장 큰 수혜대상임은 분명해 보임"
];
const title='2026년 이후 중장기 리스크 과제 제언';
const credit='<span>작업일 <time datetime="2025-12-29">2025년 12월 29일</time></span><span>작성자 <b>황승태</b></span>';
const download='<a class="rv-file" href="./risk-agenda-20251229.pptx" download>원본 PPT 내려받기 <small>11장 · 발표자 메모 포함</small></a>';
const ext=(name,url)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+'</a>';
const fsc=ext('금융위 · 종투사 공급 실적','https://fsc.go.kr/no010101/87831');
const sk=ext('SK증권 · 한국투자증권 별도 손익 2쪽','https://www.sks.co.kr/data1/research/qna_file/20261106000351311_0_ko.pdf#page=2');
const fss=ext('금감원 · 3분기 증권사 실적','https://eiec.kdi.re.kr/policy/materialView.do?num=290764&pg=&pp=20&topic=P');
const bok=ext('한국은행 · 기준금리 추이','https://www.bok.or.kr/portal/singl/baseRate/list.do?menuNo=200643');
const dart=r=>ext(r.firm,'https://dart.fss.or.kr/dsaf001/main.do?rcpNo='+r.rceptNo);
const calls=ext('Alphabet · 2025년 3분기','https://abc.xyz/investor/events/event-details/2025/2025-q3-earnings-call-2025-4oi4bac_q9/default.aspx')+' '+ext('2026년 3분기','https://abc.xyz/investor/events/event-details/2026/2026-Q3-Earnings-Call-2026-Ujou16CTw9/default.aspx');
const items=[
 ['적중',5,'발행어음과 IMA를 통한 조달이 늘어난다','52.49조 → 59.57조 원','금융위가 집계한 7개사 조달액은 2025년 말부터 2026년 6월 말까지 13.5% 늘었다. 같은 기간 한도 적용 후 모험자본 인정액은 7.68조 원에서 11.62조 원으로 51.3% 증가했다.','조달이 늘 때 적격 투자처 수요도 커진다는 방향은 맞았다. 공급 비율은 19.5%로 올해 의무비율 10%를 웃돌았다. 이 수치만으로 투자처가 부족했다고 볼 수는 없다.',fsc+' <a href="#invest">모험자본 요건</a>'],
 ['적중',5,'시장에 돈이 들어오면 증권사 수수료가 늘어난다','수수료순수익 +41.0%','한국투자증권의 3분기 수수료순수익은 전년 동기 3,270억 원에서 4,610억 원으로 증가했다. 위탁매매 수수료수익이 1,580억 원에서 2,870억 원으로 늘어난 영향이 컸다.','전 분기와 비교하면 수수료순수익은 31.8% 줄었다. 업계도 2분기 수수료수익이 늘었다가 3분기에 2조 9,575억 원 감소했다. 거래대금이 줄어들면 수수료도 빠르게 꺾인다.',sk+' '+ext('금감원 · 2분기','https://eiec.kdi.re.kr/policy/materialView.do?num=286619&pg=&pp=&topic=O')+' '+fss],
 ['부분 적중',5,'운용 규모가 커져도 수익성은 낮아질 수 있다','운용손익 −78.1%','한국투자증권의 3분기 운용손익은 전년 동기 4,080억 원에서 890억 원으로 줄었다. 같은 분기 61개 증권사의 자기매매손익도 전 분기보다 4조 186억 원 감소했다.','원문은 우량 딜 확보 경쟁이 마진을 낮출 것으로 봤다. 주가 하락과 평가손실도 운용손익을 움직인다. 원인을 구분하려면 신규 딜의 위험등급별 스프레드와 평균 운용잔액 대비 손익이 필요하다.',sk+' '+fss],
 ['수정 필요',9,'저금리가 수년간 이어질 것으로 봤다','2.50% → 3.25%','한국은행은 7월, 8월, 11월에 기준금리를 각각 0.25%p 올렸다. 11월 26일 기준금리는 원문 작성일보다 0.75%p 높았다.','장기조달을 미리 확보하자는 제언은 여전히 유효하다. 다만 낮은 금리로 조달할 시간이 넉넉하다는 전제는 흔들렸다. 고정금리로 묶는 비용과 차환 시 금리가 오를 위험을 함께 비교해야 한다.',bok+' <a href="#rate-response">금리 환경에 따른 대응</a>'],
 ['수정 필요',6,'그룹은 타 업종 인수보다 증권 재투자를 우선한다','카디프생명 인수 계약','한국투자금융지주는 12월 11일 카디프생명 지분 100%를 인수하는 주식매매계약을 체결했다. 계약 체결과 인수 완료는 구분해야 한다.','증권 자본 확충과 다른 업종 인수가 함께 진행될 수 있다. 원문에는 ROE가 유의미하게 하락하기 전이라는 조건이 있었지만 기준값은 없었다. 앞으로는 증권 증자와 지주 배당, 인수 재원을 함께 봐야 한다.',ext('연합뉴스 · 12월 11일 공시 보도','https://www.yna.co.kr/view/AKR20261211109651008')],
 ['적중',3,'AI 인프라에 대규모 투자가 이어진다','240억 → 514억 달러','알파벳의 분기 설비투자액은 2025년 3분기에서 2026년 3분기 사이 약 2.14배로 늘었다. 회사는 올해 3분기 투자의 대부분이 AI를 지원하는 기술 인프라에 쓰였다고 밝혔다.','반도체, 서버, 전력 설비가 한 투자 결정에 묶일 수 있다는 경고가 중요해졌다. 이 사례에서 확인한 범위는 투자 확대까지다. 장기 생산성이나 투자 회수율은 별도 검증이 필요하다.',calls],
 ['부분 적중',3,'공급망을 재편하는 국가의 영향력이 커진다','대중 반도체 수출 건별 심사','미국 상무부는 1월 13일 특정 고성능 반도체의 중국 수출에 조건부 개별 심사를 적용했다. 작년 12월에 예고한 방침이 구체화됐다.','정부가 거래 조건을 정한다는 진단과 맞는다. 다만 조건을 충족하면 수출할 수 있는 경로도 열렸다. 공급망의 전면 해체까지 확인된 것은 아니다.',ext('미 상무부 BIS · 수출허가 정책','https://www.bis.gov/press-release/department-commerce-revises-license-review-policy-semiconductors-exported-china')],
 ['부분 적중',4,'정부가 가계 자금의 자본시장 이동과 AI 투자를 유도한다','지분증권·펀드 101.6조 원','2026년 2분기 가계·비영리단체의 국내외 지분증권·투자펀드 운용액은 1분기 61.4조 원에서 101.6조 원으로 늘었다. 금융기관 예치금 운용액은 +29.4조 원에서 −23.3조 원으로 바뀌었다.','정책 자금도 움직였다. 2월 금융위는 평택 5라인 AI 반도체 프로젝트에 2.5조 원 규모의 지원을 승인했다. 승인액과 실제 대출액은 구분해야 한다. 다만 집을 팔아 투자했는지, 예금을 인출했는지, 새로 번 소득을 투자했는지는 이 통계로 추적할 수 없다. 부동산 비중의 장기 하락은 더 지켜봐야 한다.',ext('한국은행 · 2분기 자금순환','https://www.bok.or.kr/portal/bbs/B0000501/view.do?depth=201264&menuNo=201264&nttId=11065338&programType=newsData&relate=Y')+' '+ext('금융위 · 평택 5라인 승인','https://www.fsc.go.kr/no010101/86341')+' '+ext('연합뉴스 · 항목별 흐름','https://www.yna.co.kr/view/AKR20261007079000002?input=feed_newspic')+' <a href="#household-wealth">가계자산</a>'],
 ['판단 유보',6,'한국투자증권이 업계에서 가장 큰 수혜를 본다','7개사 수신의 약 45%','9월 말 한국투자증권의 발행어음과 IMA 부채 합계는 27.55조 원이다. 원문 7개사 중 가장 크다. 발행어음만 봐도 작년 말 21.48조 원에서 24.47조 원으로 늘었다.','가장 많이 조달한 회사가 가장 많은 이익을 냈다고 단정할 수 없다. 동일 기준으로 조달비용, 신용손실, 투입 자본을 차감한 회사별 증분이익을 비교해야 한다. 은행계 증권사의 구조적 열위도 같은 검증이 필요하다.','<a href="#kis-mirae">한투·미래에셋 비교</a> <a href="#ib-funding">9개사 공시 비교</a>']
];
const labels=['적중','부분 적중','수정 필요','판단 유보'];
const tone=x=>'rv-t'+labels.indexOf(x);
const base=[['kis',360658],['mirae',154659],['nh',83667],['kb',68646],['kiwoom',28931],['shinhan',28156],['hana',30529]];
export function compare(D){
 return base.map(([key,plan])=>{
 const r=D.promNoteDart202609.find(x=>x.key===key);
 return {r,plan,actual:Math.round((r.promNoteTril+r.imaLiabTril)*10000)};
 });
}
const tril=x=>(x/10000).toFixed(2);
function funding(D){
 const a=compare(D), total=a.reduce((s,c)=>s+c.actual,0), plan=a.reduce((s,c)=>s+c.plan,0);
 return `<section class="rv-panel"><h2>7개사 수신은 당시 가정에 얼마나 가까워졌나</h2>
 <div class="rv-big">${tril(total)}조 원 <span>원문 ${tril(plan)}조 원의 ${(total/plan*100).toFixed(1)}%</span></div>
 <p>한국투자증권과 미래에셋증권의 수신은 원문 가정보다 각각 8.52조 원, 4.73조 원 작았다. KB증권은 가정보다 3.73조 원 많았다. 업계 합계만 보면 이런 차이는 드러나지 않는다.</p>
 <div class="rv-legend"><span>2025년 원문 가정</span><span>2026년 9월 말</span><span>단위 조 원</span></div>
 <div class="rv-row rv-head"><span>회사 · 공시</span><span>발행어음 + IMA 부채</span><span>가정</span><span>실제</span><span>차이</span></div>
 ${a.map(({r,plan,actual})=>`<div class="rv-row"><span>${dart(r)}</span><div class="rv-bars" aria-hidden="true"><i style="width:${plan/3650}%"></i><i style="width:${actual/3650}%"></i></div><span>${tril(plan)}</span><b>${tril(actual)}</b><span class="${actual>plan?'rv-pos':''}">${actual>plan?'+':'−'}${tril(Math.abs(actual-plan))}</span></div>`).join('')}
 <details class="rv-method"><summary>비교 기준과 계산 근거</summary><p>원문 5쪽은 2025년 3분기 별도자본에 회사별 수신 배수(50~300%)를 적용했다. 755,246억 원에 도달할 시한은 제시하지 않았다. 80.9%는 두 금액의 비율이며 예측 정확도를 뜻하지 않는다.</p><p>회사명으로 3분기 DART 보고서를 열 수 있다. 사이트에 수록된 0.01조 원 단위 회사별 수치를 합산했다. 삼성·메리츠를 포함한 사이트의 9개사 총계(61.33조 원)와는 범위 및 반올림 차이가 있다. 금융위의 6월 말 규제상 조달액과도 집계 기준이 달라 증감률을 연결하지 않았다.</p>
 <p>원문의 수신 가정에 10%·20%·25%를 적용하면 각각 7.55조·15.10조·18.88조 원이다. 실제 의무액은 해당 시점의 규정과 기준 잔액에 따라 달라진다.</p><div class="rv-links">${fsc}<a href="#ib-funding">9개사 비교</a><a href="#venture-plan">분기 말 수신 관리</a></div></details></section>`;
}
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function verdicts(){
 return `<section class="rv-panel"><h2>당시 전망과 실제 결과</h2><p>원문에서 뽑은 아홉 가지 판단을 2026년 12월 17일까지 공개된 자료와 대조했다. 장기 과제의 실행 여부는 따로 살폈다.</p>
 <div class="rv-filters" role="group" aria-label="판정별 보기">${['전체',...labels].map((x,i)=>`<button type="button" data-rv-filter="${x}" aria-pressed="${!i}">${x} ${i?items.filter(v=>v[0]===x).length:items.length}</button>`).join('')}</div>
 ${items.map(([status,page,claim,result,fact,read,sources],i)=>`<details data-rv-item="${status}" class="rv-claim"><summary><span class="rv-badge ${tone(status)}">${status}</span><strong>${claim}</strong><span class="rv-result">${result}</span></summary>
 <div class="rv-expanded"><div class="rv-original"><b>2025년 원문 · ${page}쪽</b><blockquote>${escapeText(passages[i])}</blockquote></div>
 <div><b>확인한 사실</b><p>${fact}</p><b>리뷰 판단</b><p>${read}</p><div class="rv-links">${sources}</div></div></div></details>`).join('')}
 <details class="rv-method"><summary>판정 기준</summary><p>적중은 명시한 방향이 관측된 경우, 부분 적중은 결과 일부만 확인되거나 원인을 더 살펴야 하는 경우다. 수정 필요는 반대 증거가 나온 전제에, 판단 유보는 비교 자료가 부족한 경우에 붙였다. 사후에 나눈 항목마다 기간과 중요도가 달라 종합 점수는 매기지 않았다. 쪽수는 표지를 포함한 PPT 순서다.</p></details></section>`;
}
const actions=[
 ['테마별 집중도','반도체·서버·발전·전력기기에서 같은 최종 수요처가 투자를 줄일 때 함께 흔들리는 금액을 합산한다.','AI 투자 축소 시 공동 손실액을 그룹 한도와 대조한다.','<a href="#pnl">자산 집중도와 규제</a>'],
 ['만기 분산','한국투자증권 IMA 초기 4개 회차 2.60조 원이 2027년 12월부터 2028년 4월 사이에 만기를 맞는다.','상환액에서 같은 달 회수할 수 있는 자산을 뺀 뒤, 회수가 지연될 때도 지급 가능한지 확인한다.','<a href="#ima-maturity">회차별 만기</a>'],
 ['위기 징후','조달금리가 먼저 오르면 운용자산이 교체될 때까지 마진이 눌린다.','신규 조달금리와 만기 도래 자산의 재투자 수익률을 매주 비교한다. 마진 악화와 현금 유출이 겹치면 신규 발행 속도를 재검토한다.','<a href="#rate-response">조달금리 대응</a>'],
 ['의사결정 권한','손실을 확정해야 하는 부서가 위험 축소를 미룰 수 있다는 게 원문의 문제의식이었다.','위기 모의훈련에서 경보부터 한도 조정까지 걸린 시간과 최종 결정권자를 기록한다. 필요하면 전사 차원에서 영업 목표도 함께 조정한다.','<a href="#cash-buffer">유동성 완충 방안</a>']
];
export function renderReview(D){
 return `<article class="rv rv-review"><header class="rv-title"><a href="#pension-risk">리스크점검 목록</a> <a class="ag-return" href="#risk-agenda">원문 웹 보고서 읽기 →</a><h1>${title}</h1>
 <div class="rv-meta">${credit}<span>1년 리뷰 기준일 <time datetime="2026-12-17">2026.12.17</time></span></div></header>
 <section class="rv-lead"><div><div class="rv-kicker">시장 뷰 · 1년 리뷰</div><h2>수신은 늘었다.<br>수수료와 운용손익은 갈렸다.</h2><p>한국투자증권이 작년 3분기보다 더 벌어들인 수수료순수익은 1,340억 원이다. 같은 기간 운용손익은 3,190억 원 줄었다. 수수료 증가분으로 운용손익 감소분의 42%만 메운 셈이다.</p>${download}</div>
 <div class="rv-chart"><b>한국투자증권 별도 손익</b><small>3분기 전년 동기 비교 · 억 원</small>
 ${[['수수료순수익','+41.0%',3270,4610],['운용손익','−78.1%',4080,890]].map(([label,pct,before,after])=>`<div class="rv-pair"><strong>${label}</strong><b>${pct}</b></div>${[before,after].map((n,i)=>`<div class="rv-plot"><span>${2025+i}</span><div><i style="width:${n/46.1}%"></i></div><b>${n.toLocaleString('ko-KR')}</b></div>`).join('')}`).join('')}
 <div class="rv-links">${sk}</div></div></section>
 <p class="rv-note">원문 작성 후 353일 시점의 중간 평가다. 연간 실적은 아직 확정되지 않았다. 원문의 전망과 제언은 황승태 작성이며, 사후 판정과 해석은 AI가 공개자료를 바탕으로 작성했다.</p>
 ${verdicts()}${funding(D)}
 <section class="rv-panel"><h2>언제 수신 확대 속도를 늦춰야 할까?</h2><p>원문의 ‘Pit-in’ 제언을 지금 적용한다면, 금리 변화가 손익에 미치는 영향부터 확인할 필요가 있다.</p>
 <div class="rv-calc"><div><label for="rv-bp">조달금리가 운용수익률보다 더 오른 폭</label><div class="rv-pair"><input type="range" id="rv-bp" min="0" max="150" step="5" value="25"><output for="rv-bp" id="rv-delta">25bp</output></div></div><div>연간 순이자이익 감소액<strong id="rv-loss" aria-live="polite">250억 원</strong></div></div>
 <p class="rv-note">가정 · 10조 원 전액에 금리 차이가 1년 동안 유지될 때의 단순 계산이다. 1bp는 0.01%p다. 실제 잔액, 재조달 시점, 헤지 효과에 따라 손익은 달라진다.</p>
 <h3>원문 8~11쪽의 네 가지 제언</h3><p>아래는 2027년 점검 제안이다. 사내 도입 여부와 효과는 공개자료로 확인하지 못했다.</p>
 ${actions.map(([k,a,b,c])=>`<div class="rv-task"><strong>${k}</strong><div>${a} ${b}<div class="rv-links">${c}</div></div></div>`).join('')}</section>
 <div class="rv-bottom"><a href="#pension-risk">리스크점검 목록</a> <a class="ag-return" href="#risk-agenda">원문 웹 보고서 읽기 →</a>${download}</div></article>`;
}
export function bindReview(){
 const el=document.querySelector('.rv-review');
 if(!el)return;
 const buttons=el.querySelectorAll('[data-rv-filter]'), rows=el.querySelectorAll('[data-rv-item]');
 for(const b of buttons)b.onclick=()=>{
  for(const x of buttons)x.setAttribute('aria-pressed',String(x===b));
  for(const row of rows)row.hidden=b.dataset.rvFilter!=='전체'&&row.dataset.rvItem!==b.dataset.rvFilter;
 };
 const bp=el.querySelector('#rv-bp');
 bp.oninput=()=>{el.querySelector('#rv-delta').textContent=bp.value+'bp';el.querySelector('#rv-loss').textContent=(10*Number(bp.value)).toLocaleString('ko-KR')+'억 원';};
}

// Use the same findings in the reader and in the stand-alone review.
export function chapterReview(n){
 const rows=items.filter(x=>x[1]===n+1);
 const action=actions[n-7];
 if(!rows.length&&!action)return '';
 const labels=rows.map(([status])=>status);
 return `<details class="ag-review"><summary>1년 리뷰 펼쳐보기　${[...new Set(labels)].map(s=>`<span class="${tone(s)}">${s}</span>`).join('')}${action?' · 대응안 점검':''}</summary>
 <small>2026.12.17 기준 · AI 중간 평가</small>
 ${rows.map(([status,,claim,result,fact,read,sources])=>`<div class="ag-finding"><h3><span class="${tone(status)}">${status}</span> ${claim}</h3>
 <strong>${result}</strong><p>${fact}</p><p><b>해석</b>　${read}</p><div class="rv-links">${sources}</div></div>`).join('')}
 ${action?`<h3>${action[0]}</h3><p>${action[1]} ${action[2]}</p><small>실제 도입 여부와 효과는 공개자료로 확인되지 않았다.</small><div class="rv-links">${action[3]}</div>`:''}
 <a href="#risk-review">전체 판정과 근거 보기 →</a></details>`;
}

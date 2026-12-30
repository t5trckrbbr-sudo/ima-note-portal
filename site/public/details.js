import {renderAgenda,bindAgenda} from './risk-agenda.js';
import {renderReview,bindReview} from './risk-review.js';
import {riskByline,reviewStatus} from './risk-byline.js';
import {renderImaOldNcr,bindImaOldNcr} from './ima-ncr.js';
import {renderImaPayoffPanel,bindImaPayoffPanel} from './ima-payoff.js';
import {renderCashBufferReport,bindCashBufferReport} from './cash-buffer.js';
import {renderDealerRisk,bindDealerRisk} from './dealer-risk.js';
import {renderNoteAlm,bindNoteAlm} from './note-alm.js';
import {renderTradingFunds,bindTradingFunds} from './trading-funds.js';
import {renderVenturePlan} from './venture-plan.js';
import {renderRateResponseReport,bindRateResponseReport} from './rate-response.js';
import {firmQuarterMetrics,setExplorerFirmByName,renderIbSynchronizedExplorer,bindIbSynchronizedExplorer,renderRegulatoryCompliancePanel,bindRegulatoryCompliancePanel,renderIma3FirmsComparisonPanel,bindIma3FirmsComparisonPanel} from './curiosity.js';
const REPO='https://github.com/t5trckrbbr-sudo/ima-note-portal';
const f=(n,d=2)=>Number(n).toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
const src=(text,xrayKey='')=>`<div class="source"><b>출처 및 산정방식</b> · ${text} ${xrayKey?`<button type="button" class="source-xray-btn" data-xray="${xrayKey}">산식·근거 열기</button> · `:''}<a href="#sources">원문 확인 ↗</a></div>`;
const badge=(text,cls='blue')=>`<span class="badge ${cls}">${text}</span>`;
const panel=(title,body,note='',xrayKey='')=>`<section class="panel"><div class="panel-head"><h2>${title}</h2></div>${body}${note?src(note,xrayKey):''}</section>`;
const table=(headers,rows)=>`<div class="table-wrap"><table class="data-table"><thead><tr>${headers.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const bar=(value,max=100,color='var(--blue,#2762dc)')=>`<div class="bar-track" style="height:7px;min-width:70px;background:#edf1f5;border-radius:4px;overflow:hidden"><div class="bar-fill" style="height:100%;width:${Math.min(100,value/max*100)}%;background:${color}"></div></div>`;
const metric=(label,value,sub='',xrayKey='')=>`<div class="metric" ${xrayKey?`data-xray="${xrayKey}" tabindex="0" role="button"`:''}><span class="muted">${label}</span><strong style="display:block;font-size:30px;line-height:1.5">${value}</strong><small class="muted">${sub}</small></div>`;
const answer=(title,body)=>`<div class="callout"><b>${title}</b><p>${body}</p></div>`;
const next=(id,text)=>`<a class="btn" href="#${id}" style="margin-top:20px">다음 질문 · ${text} →</a>`;
const riskData=[
['검토안','2026년 이후 중장기 리스크 과제 제언','발행어음과 IMA로 운용자산이 커질 때, 언제 확장 속도를 늦춰야 할까? 2025년 말 전망과 1년 뒤 실제 수신·손익을 비교합니다.','AI 투자에 함께 노출된 자산과 만기 분포, 조달비용과 운용수익률의 차이','위기 징후별 보고 기준과 자산 축소 결정권자를 미리 정하고, 네 가지 대응안을 점검',null,null,'risk-agenda','#risk-agenda'],
['상','모험자본 조달 병목','2027년 3월 말 발행어음·IMA 합산 잔액이 계획보다 1조 원 낮으면 2분기 모험자본 의무액은 2,000억 원 줄어듭니다.','분기 말 합산 잔액과 다음 분기 모험자본 여유','원화 현금 보유 부담 완화와 분기 말 신규 수신 조정을 함께 협의','invest','guide-sizing-growth','venture-sourcing','#venture-plan'],
['상','금리 환경에 따른 대응','조달금리가 운용수익률보다 먼저 오르면 발행어음 마진이 좁아집니다. 운용자산 교체, 발행 속도 조절, 수시물 확대를 검토합니다.','단기금리와 실효조달금리 · 신규사 특판 · 수시물 비중과 원화 당일 지급 여력','시장성 채권 편입과 외형 조절은 기존 한도에서 관리하고, 수시물 확대 시 필요한 당일 유동성 기준을 점검','funding',null,'rate-env-response','#rate-response'],
['검토안','현금성자산 비중에 대한 이론적·케이스 분석','뱅크런·지급준비제도 진화사, 현대 현금성 버퍼 산정 이론과 발행어음 수시물 완충자산 설계 대안을 비교합니다.','고객군별·시간대별(T+0 / T+1~2) 순유출 분포, 확정 일정 유출 비중, 적격 완충자산의 당일 원화 전환성','비예측 수시 유출 분포 검증 및 원화·국내 국공채(T+0 RP)·외화국채·고객군 차등 등 6개 대안 비교','rate-response','guide-demand-note-cash-buffer','cash-buffer-analysis','#cash-buffer'],
['검토안','발행어음 ALM · FTP와 조달만기','내부이전금리(FTP)를 적용하면 영업부서 성과급을 줄이는 것 외에 회사가 얻는 이익은 무엇일까? 1년물 비중을 늘리면 추가 비용만큼 위험이 줄어들까?','위험조정 자본수익률(RAROC)과 경제이익 · 글로벌 11개 기관의 한도 사례 · 한은 스트레스 테스트와 9개사 단기조달 의존도 · 당사 지급 시험 · 30·90·180일 미재예치 원금','글로벌 은행의 성과 측정 방식을 대조하고 수신금리·조달만기별 손익과 유동성 하한을 시험','cash-buffer',null,'note-alm','#note-alm'],
['검토안','증권사·IB 위기 사례와 한국투자증권 위기 시나리오','대형 인수금융의 회수가 늦어질 때, 발행어음 이탈과 단기 차환 차질이 겹치면 결제 전에 원화를 얼마나 확보해야 할까?','글로벌 증권사·IB 위기 19곳과 생존 3곳 · 당사 1·10·30·90일 누적 현금 수요','미담보 채권의 현금화 시각과 확약 이행액을 대조하고, 1년물로 바꿀 조달 수단별 효과를 비교','note-alm',null,'dealer-risk','#dealer-risk'],
['검토안','Trading성 펀드 투자 현황 및 관리 방안','발행어음에 편입한 Income 펀드 7개의 투자 현황과 운용부서 전결로 편입한 자산의 관리 방안을 검토합니다.','펀드별 듀레이션과 유동성 등급 · 벤치마크와 기준가 변동','투자 승인 기준과 사후 점검 절차, 펀드별 손실한도 검토',null,null,'trading-funds','#trading-funds'],
['상','IMA 만기 집중','원문 초기 1~4호 2.60조 원이 2027.12~2028.04에 만기 도래합니다.','회차·월별 상환 예정액과 기초자산 회수 일정','만기별 현금흐름 대조와 차환 계획 점검','ima-maturity','guide-ima-maturity','ima-maturity'],
['중','자본효율과 수신 한도','발행어음 한도 소진과 IMA의 위험액 산정 특례를 함께 비교합니다.','자본 대비 어음 잔액·NCR·유동성 여력','투자자산 만기에 맞는 조달 수단 검토','pnl','guide-sizing-growth','capital-efficiency'],
['중','부동산·단일 자산 집중','원문은 2027년 부동산 한도 10%와 소규모 회차의 집중 위험을 제시합니다.','부동산 비중·회차 내 단일 딜 비중','회차별 분산과 기초자산 회수 가능성 점검','pnl','guide-real-estate-concentration','asset-concentration']
];
export function renderDetail(id,D){
 if(id==='pnl')return pnl(D);
 if(id==='ima-maturity')return maturity(D);
 if(id==='ib-funding')return funding(D);
 if(id==='kis-mirae')return compare(D);
 if(id==='pension-risk')return risk(D);
 if(id==='rate-response')return renderRateResponseReport(D);
 if(id==='venture-plan')return renderVenturePlan(D);
 if(id==='risk-agenda')return renderAgenda();
 if(id==='risk-review')return renderReview(D);
 if(id==='cash-buffer')return renderCashBufferReport(D);
 if(id==='dealer-risk')return renderDealerRisk();
 if(id==='note-alm')return renderNoteAlm(D.rateResponseEvidence);
 if(id==='trading-funds')return renderTradingFunds();
 if(id==='sources')return sources(D);
 return '';
}
function pnl(D){
 const rows=D.promNoteDart202609||D.promNoteFisis202606;
 const hasDart=Boolean(D.promNoteDart202609);
 return answer('많이 조달할 수 있는가와 잘 운용할 수 있는가는 다른 질문입니다.','발행어음 한도, 기업금융 자산 배분, 모험자본 의무 및 9대 고유 규제를 각각 확인하세요. 잔액·자본·IMA는 OpenDART 2026.3Q 확정치이며, 9사 동일기준 실효금리는 FISIS 2026.1H 원장을 병기합니다.')+
 panel('9대 종투사(2026.3Q OpenDART 확정), 발행어음 한도와 IMA 잔액은?',table(['증권사 (클릭 시 조달 비교)','별도자본 (3Q)','어음 잔액 (3Q)','법정한도 (200%)','한도 소진율','IMA 부채 (3Q)','실효금리 (1H FISIS)'],rows.map(r=>[
 `<button type="button" data-pnl-firm="${r.firm}"><b>${r.firm} ↗</b></button>`,`${f(r.equityTril)}조`,`<span class="xray-token" data-xray="firm:${r.firm}" tabindex="0" role="button">${f(r.promNoteTril)}조</span>`,`${f(r.legalCap200Tril)}조`,`${f(r.limitUsagePct,1)}%${bar(r.limitUsagePct,100,'var(--teal)')}`,hasDart?(r.imaLiabTril>0?`<b style="color:var(--kis-gold,#e88300)">${f(r.imaLiabTril)}조</b>`:'—'):'—',`<span class="xray-token" data-xray="firm:${r.firm}" tabindex="0" role="button">${(r.effRate26H1FisisPct??r.effRate26H1Pct)!=null?f(r.effRate26H1FisisPct??r.effRate26H1Pct)+'%':'26.09 인가'}</span>`
 ]))+`<div class="callout" style="margin-bottom:0"><b>2026.3Q 확정 합계 (OpenDART)</b> · 9사 별도 자기자본 합계 <b>${f(D.globalKpis.ib9Equity26Q3ExactTril||80.70)}조 원</b>(어음 200% 법정한도 ${f(D.globalKpis.ib9LegalCap200_26Q3Tril||161.39)}조), 발행어음 8사 합계 <b>${f(D.globalKpis.promNote26Q3ExactTril||57.24)}조 원</b>(삼성증권 0.24조 첫 발행 반영 · 메리츠 9/23 인가 후 10월 출시), 3사 IMA 수탁부채 <b>${f(D.globalKpis.ima26Q3ExactTril||4.09)}조 원</b>(5% 손실준비금 ${f(D.globalKpis.imaLossReserve26Q3Eok||2104.8,1)}억)입니다. 9사 전체 비교는 <a href="#funding" style="color:var(--teal);font-weight:600">수신 전망 분해표</a> 및 <a href="#ib-funding" style="color:var(--teal);font-weight:600">9대 증권사 조달 비교</a>에서 확인하세요.</div>`, '잔액·자본·IMA: OpenDART 2026.3Q 분기보고서(9사 별도). 상반기 어음 실효금리: 금감원 FISIS 202606(SF321·SF325) 원장 병기(분기보고서 주석 6개사 미구분).','kpi:reg-cap-300')+
 `<div class="grid2">${panel('발행어음 · 자산 배분',`${badge('2027년 원문 기준')}<div class="stat-row"><b>기업금융</b><strong>최소 50%</strong></div>${bar(50,100,'#004ea2')}<div class="stat-row"><b>부동산</b><strong>최대 10%</strong></div>${bar(10,100,'#e88300')}<p class="muted">기타 자산은 실제 기업금융·부동산 배분 후 잔여분입니다. 최소·최대 한도를 더해 실제 배분으로 해석하지 않습니다.</p>`,'금융투자업규정 제4-102조의8에 관한 저장소 요약. 실제 구성은 세 유형의 합계 100%.','kpi:reg-cap-300')}${panel('IMA · 자산 배분',`${badge('2027년 원문 기준','amber')}<div class="stat-row"><b>기업금융</b><strong>최소 70%</strong></div>${bar(70,100,'#e88300')}<div class="stat-row"><b>부동산</b><strong>최대 10%</strong></div>${bar(10,100,'#0a1e3c')}<p class="muted">원문은 기타 자산 20% 이하를 제시합니다. 구성비는 상품별 운용내역과 규정 적용 범위를 함께 확인해야 합니다.</p>`,'저장소 제도 요약. 인가·상품별 적용 조건은 현행 규정 원문 확인 필요.','kpi:reg-cap-300')}</div>`+
 panel('모험자본 의무는 별도 교차 규제입니다.',`<div class="grid3">${metric('2026년','10%','총 운용자산 대비','kpi:vc-mandate-20')}${metric('2027년','20%','전년 대비 +10%p','kpi:vc-mandate-20')}${metric('2028년 이후','25%','저장소 제도 일정','kpi:vc-mandate-20')}</div><div class="callout">기업금융·부동산·기타의 합계 100%에 모험자본 20%를 더하지 않습니다. 기존 자산유형 안에서 인정 요건을 만족하는 금액을 따로 계산합니다.</div><p>중견기업·A급 채권의 인정 상한은 모험자본 의무액의 <b>30%</b>. 2027년 기준 총 운용자산의 <b>6%</b>에 해당합니다.</p>`,'저장소 Module B-3 · 의무액 = 총 운용자산 × 의무비율. 인정 상한 = 20% × 30% = 6%.','kpi:vc-mandate-20')+
 renderRegulatoryCompliancePanel(D)+
 `<p class="source">KB증권 4.53%(FISIS 26.1H)는 원문상 과거 약정물 이자정산 등이 반영된 기간 실효금리입니다. 평균잔액·기간 차이가 있어 신규 고시금리와 직접 비교하지 않습니다. 3사 IMA 수탁부채(4.09조 원)는 발행어음 잔액(57.24조 원)과 구분 표시합니다.</p>`+next('invest','규제 부담을 비용으로 바꾸면?');
}
function maturity(D){
 const a=D.imaTranchesKis,imaNote=D?.fundingForecast2027?.ima27RationaleNote||'';
 return answer('2027년 말에는 성장률과 함께 “언제 돈을 돌려줘야 하나”를 봅니다.','OpenDART 2026.3Q 기준 3사 IMA 수탁부채는 4.09조 원(한투 3.08조·NH 0.64조·미래에셋 0.38조, 5% 손실준비금 2,104.8억 원)에 도달했으며, 한국투자 초기 1~4호 2.60조 원의 만기가 2027.12~2028.04 5개월 안에 집중 도래합니다.')+
 renderIma3FirmsComparisonPanel(D)+
 renderImaPayoffPanel()+
 panel('초기 IMA 4개 회차 · 만기 타임라인 (2027.12 ~ 2028.04)',`<div class="grid3">${metric('3사 IMA 부채 (26.3Q)','4.09조 원','한투 3.08 · NH 0.64 · 미래 0.38','kpi:ima-kis-260')}${metric('초기 1~4호 차환벽','2.60조 원','2027.12 — 2028.04 (5개월)','kpi:ima-kis-260')}${metric('1호 연말 집중도','42.3%','27.12 단일 회차 1.10조 도래','kpi:ima-kis-260')}</div><div style="display:grid;grid-template-columns:repeat(5,minmax(90px,1fr));gap:16px;overflow:auto;padding:25px 0">${['2027-12','2028-01','2028-02','2028-03','2028-04'].map(m=>{let t=a.find(t=>t.maturity===m);const barColor=m==='2027-12'?'#c4362e':m==='2028-04'?'#004ea2':'#e88300';return `<button class="chip" data-maturity="${m}" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:185px;background:#f5f8fe;border:1px solid #d9e2ef;padding:12px"><span style="color:${t?barColor:'#8b9ab0'};font-size:20px;font-weight:700">${t?f(t.amountTril):'—'}</span><span style="display:block;background:${t?barColor:'#d9e2ef'};width:38px;height:${t?t.amountTril/1.1*100:2}px;border-radius:5px 5px 0 0;margin:8px 0"></span><b>${m.replace('-','.')}</b><small>${t?t.tranche:'해당 회차 없음'}</small></button>`}).join('')}</div><div id="maturity-detail" class="callout" aria-live="polite">월을 선택하면 회차와 관리 포인트를 볼 수 있습니다.</div>${imaNote?`<div class="callout amber" style="margin-bottom:0"><b>2027E IMA 5.0조 원 전망 유지 배경</b> · ${imaNote}</div>`:''}`,'OpenDART 2026.3Q 별도 재무상태표(IMA 금융부채·손실준비금) 및 저장소 imaTranchesKis. 상품 원문 약정·중도환매·재투자 여부 재확인 필요.','kpi:ima-kis-260')+
 renderImaOldNcr()+
 panel('발행어음과 IMA, 어떤 점이 다를까?',table(['비교 항목','발행어음','IMA'],[
 ['조달 한도','<span class="xray-token" data-xray="kpi:reg-cap-300" tabindex="0" role="button">별도자본의 200%</span>','<span class="xray-token" data-xray="kpi:reg-cap-300" tabindex="0" role="button">발행어음 합산 300%</span>'],['만기','1년 이내','중장기·폐쇄형 중심, 상품별 확인'],['수익 구조','약정금리','운용 실적에 따른 배당 · 목표수익률은 비보장'],['원금 지급','발행 증권사 신용에 의존','만기 보유 시 지급 약정 · 발행사 신용에 의존'],['예금자보호','대상 아님','대상 아님'],['중도해지','상품 약정에 따른 이율·조건 (원금 보전)','중도해지 제한 · 운용손실 및 해지수수료로 원금손실 가능'],['기업금융 · 모험자본 · 부동산','기업금융 50%↑ · 모험자본 20%(27E) · 부동산 10%↓','기업금융 70%↑ · 모험자본 20%(27E) · 부동산 10%↓'],['유동성비율 · 구분관리','<span class="xray-token" data-xray="reg-rule:4" tabindex="0" role="button">1·3개월 유동성 ≥100% (수시물 1M 100% 산입)</span> · 구분계리','<span class="xray-token" data-xray="reg-rule:4" tabindex="0" role="button">1·3개월 유동성 ≥100%</span> · 자기신탁 구분관리(자전거래 금지)'],['손실흡수 · 신NCR · 레버리지','위험액 100% 반영 · 규제 레버리지(1,100%) 차감 특례','5% 고유충당금 적립 시 위험액 50% 감경 · 레버리지 차감 특례'],['금감원 보고 주기 · 위반 제재','<span class="xray-token" data-xray="reg-rule:0" tabindex="0" role="button">월보(익월말)·분기보(45일)</span> · 법 제416·420·428·449조 제재','<span class="xray-token" data-xray="reg-rule:7" tabindex="0" role="button">월보·분기보·분기 합동점검</span> · 법 제416·420·428·444조 제재']
 ])+`<div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="#pnl">9대 고유 규제 · 금감원 보고주기 · 복구기한 · 법적 페널티 총람 보기 →</a><a class="btn" href="?mode=comparison&topic=0#regulations" data-reg-jump>규정모음집 · 발행어음·IMA 조문 12대 비교 →</a></div>`,'저장소 Module D-2 · 자본시장법 제33조·제77조의3·제416조·제420조·제428조, 시행령 제77조의6, 금융투자업규정 제3-24조의4·제4-102조의6~9 요약.','kpi:reg-cap-300')+next('pension-risk','투자자와 운용자가 점검할 위험은?');
}
function funding(D){
 return renderIbSynchronizedExplorer(D)+
 panel('조달 수단의 순운용마진은 같은 기준인가?',table(['수단','원문 추정 마진','해석 시 확인'],[['RP','10~30bp','담보·헤지·유동성 비용과 만기'],['발행어음','<span class="xray-token" data-xray="kpi:margin-150-200" tabindex="0" role="button">150~200bp</span>','기업신용위험·손실·자본 비용'],['IMA','<span class="xray-token" data-xray="kpi:margin-150-200" tabindex="0" role="button">120~180bp</span>','보수·초과수익 배분 구조 · 동일 의미의 NIM 아님'],['CP·전단채·콜','30~80bp','운용자산과 차환 비용'],['ELS·DLS','30~70bp','발행마진 · 헤지 손익 변동']]),'저장소 Module E-3의 추정 범위. 감사된 상품별 순익 또는 동일 위험 기준 비교가 아니며 수익 보장·우열의 증거로 사용하지 않음.','kpi:margin-150-200')+next('kis-mirae','한국투자와 미래에셋의 차이는?');
}
function noteExpansionComparison(D) {
  const comparison = D.promNoteExpansionComparison;
  const firms = ['kis', 'mirae'].map(key => D.promNoteDart202609?.find(firm => firm.key === key));
  if (!comparison?.balancesKrwThousands || firms.some(firm => !firm)) return '';

  const [kisRates, miraeRates] = firms.map(firm => D.ib9FirmsFunding202606?.find(row => row.firm === firm.firm)?.effRates26H1);
  const firmColors = { kis: '#004ea2', mirae: '#b65f00' };
  const capScale = Math.ceil(Math.max(...firms.map(firm => firm.legalCap200Tril)) / 10) * 10;
  const capTicks = Array.from({ length: capScale / 10 + 1 }, (_, i) => i * 10);
  const toTril = amount => amount / 1e9;
  const groups = [['promNote', '발행어음'], ['rp', 'RP 매도']].map(([key, label]) => ({
    key, label,
    rows: firms.map(({ key: firmKey, firm }) => {
      const { start, end } = comparison.balancesKrwThousands[firmKey][key];
      return { firmKey, firm, start, end, change: toTril(end - start), growth: (end - start) / start * 100 };
    })
  }));
  const changeScale = Math.ceil(Math.max(1, ...groups.flatMap(group => group.rows.map(row => Math.abs(row.change)))));
  const signed = (value, decimals) => `${value < 0 ? '−' : value > 0 ? '+' : ''}${f(Math.abs(value), decimals)}`;
  const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

  return `<section class="panel note-expansion-panel" id="note-expansion-comparison" aria-labelledby="note-expansion-title">
    <div class="panel-head">
      <div>
        <h2 id="note-expansion-title">한투와 미래에셋은 발행어음을 얼마나 늘렸을까?</h2>
        <p>현재 한도 사용률과 같은 기간의 발행어음·RP 잔액 변화를 비교합니다.</p>
      </div>
    </div>
    <figure class="note-limit-chart">
      <figcaption>발행어음 잔액 · 법정 한도 <span>2026년 3분기 말 별도 공시</span></figcaption>
      ${firms.map(firm => `<div class="note-limit-row" data-note-limit-firm="${firm.key}" style="--note-firm-color:${firmColors[firm.key]}">
        <div class="note-limit-head">
          <b>${firm.firm}</b>
          <strong>${f(firm.limitUsagePct, 1)}% <small>한도 사용</small></strong>
        </div>
        <div class="note-limit-meter" aria-hidden="true">
          <span class="note-limit-ceiling" style="width:${firm.legalCap200Tril / capScale * 100}%"></span>
          <span class="note-limit-balance" style="width:${firm.promNoteTril / capScale * 100}%"></span>
        </div>
        <p>잔액 <b>${f(firm.promNoteTril)}조</b> · 법정 한도 ${f(firm.legalCap200Tril)}조 · 미사용 ${f(firm.legalCap200Tril - firm.promNoteTril)}조</p>
      </div>`).join('')}
      <div class="note-limit-axis" aria-hidden="true">${capTicks.map(tick => `<span>${tick}조</span>`).join('')}</div>
      <p class="note-chart-source"><span class="note-limit-key"></span>진한 막대는 잔액, 옅은 막대는 법정 한도입니다. 법정 한도는 별도 자기자본의 200%입니다.
        ${firms.map(firm => link('https://dart.fss.or.kr/dsaf001/main.do?rcpNo=' + firm.rceptNo, firm.firm + ' 분기보고서')).join(' · ')}
      </p>
    </figure>
    <figure class="note-change-chart" id="note-funding-changes">
      <figcaption>조달 잔액 증감 <span>${comparison.periodLabel} · 양사 별도</span></figcaption>
      <div class="note-change-groups">
        ${groups.map(({ key, label, rows }) => `<section class="note-change-group" aria-labelledby="note-change-${key}">
          <h3 id="note-change-${key}">${label}</h3>
          ${rows.map(row => `<div class="note-change-row" data-note-change="${key}:${row.firmKey}" style="--note-firm-color:${firmColors[row.firmKey]}">
            <div class="note-change-head">
              <b>${row.firm}</b>
              <strong>${signed(row.change, 2)}조 <small>${signed(row.growth, 1)}%</small></strong>
            </div>
            <div class="note-debt-track" aria-hidden="true"><i class="${row.change < 0 ? 'note-debt-down' : 'note-debt-up'}" style="width:${Math.abs(row.change) / changeScale * 50}%"></i></div>
            <p class="note-change-balances">${f(toTril(row.start))}조 → ${f(toTril(row.end))}조</p>
          </div>`).join('')}
          <div class="note-change-axis" aria-hidden="true"><span>−${changeScale}조</span><span>0</span><span>+${changeScale}조</span></div>
        </section>`).join('')}
      </div>
      <p class="note-chart-source">증감액과 증가율은 반올림 전 공시 잔액으로 계산했습니다.
        ${link(comparison.sources.kis, '한국투자증권 별도 주석 18')} · ${link(comparison.sources.mirae, '미래에셋증권 별도 주석 20')}
      </p>
    </figure>
    <div class="note-expansion-takeaway">
      <b>미래에셋이 발행어음 한도를 덜 쓰는 배경</b> <span class="badge amber">공개 자료 기반 추정</span>
      <p><strong>단기자금은 RP</strong>${kisRates && miraeRates ? `가 유리했습니다. 2026년 상반기 미래에셋은 RP ${f(miraeRates.rp)}%·어음 ${f(miraeRates.promNote)}%, 한투는 RP ${f(kisRates.rp)}%·어음 ${f(kisRates.promNote)}%였습니다.` : '로도 조달할 수 있습니다.'}</p>
      <p><strong>장기자금은 회사채</strong>로 만기를 확보해 장기 운용자산에 맞추고, 단기 어음의 차환 부담을 낮출 수 있습니다.</p>
      <p class="note-chart-source">조달 실효금리 · FISIS SF321 ${link('https://fisis.fss.or.kr/', '원천 통계')} · <a data-qa-jump href="?q=guide-mirae-note-growth#questions">근거와 추가 설명</a></p>
    </div>
  </section>`;
}

function compare(D){
 const c=D.kisVsMiraeComparison.ncrAndLeverage202606;
 const pair=['kis','mirae'].map(key=>D.promNoteDart202609.find(r=>r.key===key));
 const both=(label,show)=>[label,...pair.map(r=>show(r,firmQuarterMetrics(r)))];
 return answer('전사 비교는 전략의 차이를 보여주지만, 발행어음의 순이익을 분리해 주지는 않습니다.','별도·연결 기준과 규제상 차감을 구분하세요. 리테일 이자 차감 잔여액에는 전사 이자비용이 남아 있어 IB의 독립 손익으로 해석할 수 없습니다.')+
 noteExpansionComparison(D)+
 panel('같은 눈금으로 보는 자본과 레버리지',`${badge('2026.3Q · OpenDART')}${table(['지표',...pair.map(r=>r.firm)],[
   both('9월 말 별도 예수부채',(_,q)=>f(q.depositsTril)+'조'),
   both('별도 자산 / 자기자본',r=>`${f(r.assetsTril)} / ${f(r.equityTril)}조`),
   both('3분기 보고서 · 발행어음 평잔',r=>f(r.fundingInQ3Report.promNoteAvgMil/1e6,3)+'조'),
   both('3분기 보고서 · RP 매도 평잔',r=>f(r.fundingInQ3Report.rpAvgMil/1e6,3)+'조'),
   both('9월 말 규제 레버리지',r=>r.regLeveragePct==null?'—':f(r.regLeveragePct,1)+'%'),
   both('회계 레버리지 · 자산 ÷ 자본',(_,q)=>`<button type="button" class="xray-token" data-xray="kpi:kis-mirae-lev">${f(q.leverage)}배</button>`),
   both('연결 영업용순자본 / 총위험액',r=>`${f(r.consolNetCapitalMil/1e6)} / ${f(r.consolRiskMil/1e6)}조`),
   both('연결 영업용순자본 ÷ 총위험액',(_,q)=>f(q.coverage,1)+'%'),
   both('연결 순자본비율(NCR)',r=>f(r.consolNcrPct,1)+'%'),
   both('별도 이자손익 · 7~9월',(_,q)=>f(q.interestEok,1)+'억'),
   both('별도 이자손익 · 1~9월',(_,q)=>f(q.interest9MEok,1)+'억')
 ])}<details class="rr-disclosure"><summary>6월 말 규제 레버리지와 위험액 세부 항목 보기</summary>${badge('전사 기준 · 2026.2Q')}${table(['지표','한국투자증권','미래에셋증권'],[
 ['별도 자산 / 자기자본',`${f(c.kis.assetsTril)} / ${f(c.kis.equityTril)}조`,`${f(c.mirae.assetsTril)} / ${f(c.mirae.equityTril)}조`],['회계 레버리지',`${f(c.kis.rawLeverageX)}배`,`${f(c.mirae.rawLeverageX)}배`],['규제 레버리지',`<span class="xray-token" data-xray="kpi:kis-mirae-lev" tabindex="0" role="button">${f(c.kis.regLeveragePct,1)}%</span>${bar(c.kis.regLeveragePct,1100,'#004ea2')}`,`<span class="xray-token" data-xray="kpi:kis-mirae-lev" tabindex="0" role="button">${f(c.mirae.regLeveragePct,1)}%</span>${bar(c.mirae.regLeveragePct,1100,'#e88300')}`],['연결 순자본 / 위험액',`${f(c.kis.consolCapOverRiskPct,1)}%`,`${f(c.mirae.consolCapOverRiskPct,1)}%`],['개별 순자본 / 위험액',`${f(c.kis.indivCapOverRiskPct,1)}%`,`${f(c.mirae.indivCapOverRiskPct,1)}%`],['개별 자본 차감항목',`${f(c.kis.indivDeductedCapTril)}조`,`${f(c.mirae.indivDeductedCapTril)}조`],['연결 시장 / 신용위험액',`${f(c.kis.consolMktRiskTril)} / ${f(c.kis.consolCrdRiskTril)}조`,`${f(c.mirae.consolMktRiskTril)} / ${f(c.mirae.consolCrdRiskTril)}조`]
 ])}</details>`,'3분기 보고서의 자금조달 실적과 별도 재무제표를 사용했습니다. 한국투자증권의 9월 말 규제 레버리지는 확인되지 않아 비워 두었습니다. 두 회사의 6월 말 규제 지표는 FISIS 기준입니다. 이자손익은 별도 이자수익에서 이자비용을 차감했습니다.','kpi:kis-mirae-lev')+
 panel('전사 이자손익 세부 구성 · 2025년과 2026년 상반기',`<div class="chips" role="group" aria-label="이자손익 기간"><button class="chip active" data-ledger="2025_FY">2025년 연간</button><button class="chip" data-ledger="2026_1H">2026년 상반기</button></div><div id="ledger-detail" aria-live="polite">${ledger(D,'2025_FY')}</div>`,'저장소 FISIS SF321. 전체 이자수익·비용과 리테일 신용이자 차감 잔여액이며 상품별 NIM이 아닙니다. 영업비용·신용손실·비이자손익 미반영.')+
 panel('별도 ROE · 연간, 상반기, 1~9월 누적',table(['기간','한국투자 별도 ROE','미래에셋 별도 ROE','비교 시 유의점'],[...D.kisVsMiraeComparison.annualTrajectory.map(r=>[r.period,r.kisStandaloneRoe+'%',r.miraeStandaloneRoe+'%',r.period==='2023'?'한국투자 일회성 배당 포함':r.period==='2026.1H'?'반기 연환산':r.period==='2025'?'연결 ROE 19.7% / 12.4%와 구분':'연간 별도 기준']),
   both('2026년 1~9월',(_,q)=>f(q.roe9MAnnualPct,1)+'%').concat('9개월 누적 연환산 · OpenDART')
 ]),'1~9월 ROE는 별도 순이익을 전년 말과 9월 말 평균 자기자본으로 나눈 뒤 12/9를 곱했습니다. 전사 실적 기준입니다.')+next('pension-risk','2027년 무엇을 점검할까?');
}
function ledger(D,period){const l=D.kisVsMiraeComparison.nimLedgerSf321Eok[period];return table(['항목 / 억 원','한국투자증권','미래에셋증권'],[['이자수익 합계','intInc'],['채권이자','bondInt'],['기업여신·CP이자','corpLoanCpInt'],['리테일 신용공여이자','retailCreditInt'],['기타 이자수익','otherIntInc'],['이자비용 합계','intExp'],['RP 이자비용','rpExp'],['발행어음 이자비용','promNoteExp'],['사채 이자비용','bondExp'],['차입금 이자비용','borrExp'],['기타 이자비용','otherIntExp'],['전사 순이자손익 (원문)','netInt'],['리테일 이자 차감 잔여액 (원문)','netIntExRetail']].map(([label,k])=>[label,f(l.kis[k],0),f(l.mirae[k],0)]))+(period==='2026_1H'?'<div class="callout"><b>원문 산술 불일치 · 재확인 필요</b><p>미래에셋 12,026 − 9,816 = 2,210억이나 원문 순이자는 2,209억입니다. 원문 2,209 − 3,085 = −876억이나 잔여액은 −875억으로 수록되어 있습니다. 표는 원문을 보존합니다.</p></div>':'');}
const riskReports={
 '#risk-agenda': {label:'중장기 리스크 보고서 열기 →',tag:badge('시장 뷰','blue')},
 '#venture-plan': {label:'분기 말 수신 협의안 보기',tag:badge('현업 협의안','blue')},
 '#rate-response': {label:'금리 환경 대응 보고서 열기 →',tag:badge('스토리라인 보고서','green')},
 '#cash-buffer': {label:'이론 · 케이스 분석 보고서 열기 →',tag:reviewStatus},
 '#dealer-risk': {label:'위기 경로와 지급 시뮬레이션 보기',tag:reviewStatus},
 '#note-alm': {label:'발행어음 ALM 검토 쟁점 보기',tag:reviewStatus},
 '#trading-funds': {label:'Trading성 펀드 관리 방안 보기 →',tag:''}
};
const riskLabels={'상':'높음','중':'보통','검토안':'검토안'};
function risk(D){return (
 panel('2027년 주요 리스크 체크리스트',`<div class="panel-head"><div class="chips" role="group" aria-label="위험도 필터"><button class="chip active" data-risk="all">전체 ${riskData.length}</button>${Object.entries(riskLabels).map(([value,label])=>`<button class="chip" data-risk="${value}">${label} ${riskData.filter(r=>r[0]===value).length}</button>`).join('')}</div><span id="risk-progress" class="badge">0 / ${riskData.length} 점검</span></div><div id="risk-list">${riskData.map((r)=>{const report=r[8];return `<article data-risk-row="${r[0]}" data-risk-id="${r[7]}" style="border-top:1px solid #e4eaf1;padding:21px 0"><div class="panel-head"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-check="${r[7]}" style="width:18px;height:18px;accent-color:#295dd8">${report?`<a href="${report}" style="color:inherit;text-decoration:none"><b>${r[1]}</b></a>`:`<b>${r[1]}</b>`}</label>${riskReports[report]?.tag||''}</div>${badge(riskLabels[r[0]],r[0]==='상'?'amber':r[0]==='중'?'blue':'green')}</div>${report ? riskByline(r[7]) : ''}<p>${r[2]}</p><div class="grid2"><div><small class="muted">모니터링</small><p>${r[3]}</p></div><div><small class="muted">확인할 행동</small><p>${r[4]}</p></div></div><div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;font-size:12px;margin-top:10px">${report?`<a class="btn primary" href="${report}" style="font-size:.875rem">${riskReports[report].label}</a>`:''}
${r[7]==='risk-agenda'?'<a class="btn" href="#risk-review">1년 리뷰 보기</a><a href="./risk-agenda-20251229.pptx" download>원본 PPT</a>':''}
${r[7]==='note-alm'?'<a class="btn" href="#dealer-risk">증권사 위기 사례와 당사 시나리오</a>':''}
${r[7]==='dealer-risk'?'<a class="btn" href="?view=ks-test#dealer-risk">당사 지급 시험</a><a href="?view=alm-cases#dealer-risk">역사적 사례 22곳</a>':''}
${r[5]?`<a href="#${r[5]}" style="color:var(--teal);font-weight:600">관련 데이터 확인 →</a>`:''}
${r[6]?`<a href="?q=${r[6]}#questions" data-qa-jump="${r[6]}" style="color:#295dd8;font-weight:600">관련 Q&A 해설 →</a>`:''}</div></article>`;}).join('')}</div><button class="btn" id="reset-checks">점검 초기화</button>`,'저장소 Module G-2의 위험도와 관리 가정 · 중장기 리스크 제언, 현금성자산 비중, 발행어음 ALM, 증권사·IB 위기 사례, Trading성 펀드는 검토안입니다. 회차 집중 기준·수시물 버퍼 비중 등은 사내 관리 기준이며 일률적인 법정 한도가 아닙니다.')+
 next('sources','숫자와 규정의 근거는?'));}
function sources(D){return answer('숫자의 출처, 기준일, 해석 범위를 함께 확인하세요.','이 사이트는 ima-note-portal의 제공 데이터를 재구성했습니다. 저장소가 “검증”으로 명명한 자료이며, 사이트 제작 과정에서 모든 공시 원장을 독립적으로 재검증한 것은 아닙니다.')+
 panel('이 대시보드의 데이터 기준',`<div class="grid3">${metric('재무·발행어음·IMA','2026.3Q','OpenDART 9대 종투사 분기보고서 확정')}${metric('세부원장·자금순환','2026.2Q','FISIS 202606 · 한은 ECOS 281Y002 병기')}${metric('국고채 최종호가',D.meta.treasuryAsOf,`한국은행 ECOS 817Y002 · 2027년 수신 ${f(D.globalKpis.promNoteIma27EstTril,0)}조 전망`)}</div><div class="chips"><a class="btn" href="./source-guide.md" download>원문 기획서 내려받기 ↓</a><a class="btn" href="./data.json" download="ima-note-data.json">전체 데이터 내려받기 ↓</a><a class="btn" href="${REPO}/blob/32a997602ee354aaea36e64d0346449435340d21/SITE_BUILD_GUIDE.md" target="_blank" rel="noopener">마스터 기획서 ↗</a><a class="btn" href="${REPO}" target="_blank" rel="noopener">GitHub 저장소 ↗</a></div>`,'OpenDART 2026.3Q 확정 분기보고서(117개 원문 SHA-256 검증)와 FISIS 202606·ECOS·KOFIA 원장을 출처 경계별로 구분 표시합니다.')+
 panel('읽기 전에 알아둘 데이터 쟁점',table(['항목','화면에서의 처리'],[
 ['분기 말 수신과 모험자본 의무','직전 분기 말 발행어음과 IMA 합산 조달액을 기준으로 2027년에는 20%를 적용합니다. <a href="#venture-plan">현업 협의안과 규정 근거</a>'],
 ['국고채 · 2026년 12월 11일','국고채 1·2·3·5·10년물은 금융투자협회 오후 최종호가 기준입니다. 11월 13일 증권사 고시금리 비교와 AAA 은행채 기준은 당시 값으로 유지합니다. <a data-loan-jump href="?view=rate-curve#rate-response">STEP 02 국고채 수익률곡선</a>'],
 ['FISIS 세부 통계',`${D.meta.fisisCheckedOn} 확인 결과 9월까지 조회한 은행·증권 통계의 마지막 관측월은 6월입니다. 조달수단별 잔액·실효금리와 4대 은행 가계·소호·법인 분류는 6월 기준을 유지했습니다. <a href="${D.meta.fisisNotice}" target="_blank" rel="noopener noreferrer">금감원 9월 말 자료 공표 예정일 · 12월 26~31일 ↗</a>`],
 ['9사 실적 · 2026년 3분기','<a href="#ib-funding">9사 비교</a>의 평잔과 이자율은 각 사의 자금조달 실적에서 확인한 항목만 표시합니다. 예수부채는 9월 말 별도 재무상태표 금액입니다. 별도 손익은 7~9월과 1~9월을 구분하고, 판관비율과 연환산 ROE는 1~9월 누적으로 계산했습니다.'],
 ['가계대출 · 2026년 9월 말','전 금융권 가계대출은 가계신용 통계에서 판매신용을 제외한 잔액입니다. 은행권 가계·기업대출은 금융시장 동향 11월 말까지 따로 표시합니다. <a data-loan-jump href="?view=household-lenders#rate-response">업권별 3분기 증감 보기</a>'],
 ['4대 은행 대출 · 2020년 이후','국민·신한·하나·우리은행의 가계·소호·법인 원화대출을 금감원 FISIS SA047에서 집계합니다.<br>소호는 기업대출 중 개인사업자 대출입니다. 9월 말 총액과 3분기 순증은 각 은행의 6월·9월 경영공시로 따로 집계했습니다. <a href="?view=loan-growth#rate-response" data-loan-jump>4대 은행 순증과 잔액 보기</a> · <a data-loan-jump href="?view=bank-disclosure#rate-response">9월 말 경영공시 보기</a>'],
 ['전 금융권 대출 · 2026년 6월 말','한국은행 가계대출은 판매신용을 제외하고, 기업대출은 개인사업자를 포함합니다.<br>가계자산 탭의 자금순환 금융부채는 소규모 개인사업자와 비영리단체까지 포괄합니다. <a href="?view=loan-balances#rate-response" data-loan-jump>잔액과 은행권 비교 →</a>'],
 ['26.3Q OpenDART vs 26.2Q FISIS','9사 별도자본(80.70조)·발행어음(57.24조, 삼성 0.24조 첫 발행 포함)·3사 IMA 부채(4.09조)·3Q/9M 손익·연결 NCR은 OpenDART 2026.3Q 확정치로 갱신했고, 실효금리·이자손익 세부 원장(SF321), 차입부채(SF325), 고객예수금(SF324), 규제 레버리지·유동성 및 ECOS 자금순환은 2026.2Q 기준입니다.'],['61.33조(3Q)와 58.54조·57.26조(2Q)',`기본 출발선은 OpenDART 2026.3Q 확정 61.33조(어음 57.24+IMA 4.09)이며, 2027E ${f(D.globalKpis.promNoteIma27EstTril)}조까지 순증은 +${f(D.globalKpis.promNoteIma27EstTril-61.33)}조(+${f((D.globalKpis.promNoteIma27EstTril/61.33-1)*100,1)}%). 계산기에서 26.2Q 비교선(58.54조/57.26조)도 선택 조회 가능합니다.`],['2027년 수정 전망 (IMA 5조 유지)',`발행어음 ${f(D.globalKpis.promNote27EstTril)}조 + IMA ${f(D.globalKpis.ima27EstTril)}조 = ${f(D.globalKpis.promNoteIma27EstTril)}조. 3사 IMA가 26.3Q 4.09조에 도달했으나 한투 최근 1.5개월당 2,000억 페이스와 2027.12 1호(1.10조) 상환분을 감안해 IMA 5조 전망을 유지합니다.`],['P-CBO 기회비용', 'KIS자산평가 AAA 은행채 3년물 4.113%(2026.11.13)를 조달원가 3.15% 차감 후 비교용 순스프레드 96.3bp로 적용. 정상 기업금융 가정 150bp와의 차이 53.7bp.'],['모험자본 RAROC · 잠재시장','KOFIA 민평(2026-11-13), 금투업규정 별표 5·10 위험값, 조달원가(3.15%)·목표 CoE(11%) 가정에 기반한 방법론 비교이며 회사별 내부 허들레이트와 다를 수 있음.'],['모험자본 비율','자산 3분류의 100%와 별도 교차 규제. 중견·A급 상한도 별도 표시.'],['9개사 차입부채 합계','7개 항목 합계 472.65조와 기재 총계 472.75조 사이 0.10조 차이. 원장 항목별 반올림 단수차 누적분.'],['2026년 상반기 미래에셋','순이자 및 리테일 이자 차감 잔여액의 1억 원 차이. FISIS SF321 억 단위 반올림 단수차 표시.'],['퇴직연금 상품 조건','구 원문 5,000만 원 저축은행 상한은 2025.09.01 예금자보호 상향에 연동해 기관당 1억 원으로 반영. 어음·IMA 연금 편입은 감독규정 개정 여부 확인 필요.'],['전사 손익과 상품 손익','9사 순영업수익·판관비율·ROE(SF307·DART) 및 리테일 이자 차감 잔여액은 전사 실적이며 상품별 NIM 또는 독립 IB 손익이 아님.'],['가계자산 3대 통계 구분','연간 실물+금융 총자산(16,641.3조)은 국민대차대조표(ECOS 291Y505, 2025말), 분기 세부 금융상품 시계열(6,930.2조)은 자금순환(ECOS 281Y002, 2026.2Q), 분위별 분포(상위 20% 17.46억)는 가계금융복지조사(ECOS 903Y212, 연 1회 3월 말 기준)로 원천과 기준시점을 분리 표기.'],['주요 5개국 가계자산 편제 경계','한·미·영·일·중 5개국 비교 시 미국 Fed Z.1(B.101)의 MMF(예금성 분리·펀드 편입)와 비법인기업지분($19.1T), 영국 ONS 사적연금 중심 구조, 중국 NBS·PBOC 공식 통계와 사회과학원(NIFD)·Allianz 통합 추계 차이를 국가별 주석에 명시.']
 ]), '원문 내부 대조 및 화면 산식. 독립 통계 원장 검증과 구분.')+
 `<div class="grid2">${panel('법령 · 무엇을 확인할까?',`<div style="display:grid;gap:18px">${[
 ['자본시장과 금융투자업에 관한 법률','제30조·제33조(월보/분기보)·제77조의3(종투사 고유업무)·제416·420·428·444·449조(제재·과징금·벌칙)','https://www.law.go.kr/법령/자본시장과금융투자업에관한법률'],['자본시장법 시행령','제36조(업무보고서 기한)·제77조의6(한도 200/300%·만기·기업금융·자기신탁 구분관리)','https://www.law.go.kr/법령/자본시장과금융투자업에관한법률시행령'],['금융투자업규정 · 시행세칙','제3-24조의4(1·3개월 유동성≥100%·레버리지 차감)·제3-28조(적기시정)·제4-102조의6~9·제5-23조의2(RP유동성)·별표 5·10','https://www.law.go.kr/행정규칙/금융투자업규정'],['금융소비자보호에 관한 법률','제19조(설명의무)·제21조(부당권유)·제47조(위법계약해지권)·제57조(수입 50% 이하 과징금)','https://www.law.go.kr/법령/금융소비자보호에관한법률'],['퇴직연금감독규정','제9조제3항 자사상품 금지 · 저축은행 보호한도 연동','https://www.law.go.kr/행정규칙/퇴직연금감독규정'],['금융위원회','2025.04.09 종투사 기업금융 경쟁력 제고방안 · 모험자본 개편 원문','https://www.fsc.go.kr/']
 ].map(([title,desc,url])=>`<a href="${url}" target="_blank" rel="noopener" style="display:block"><b>${title} ↗</b><br><small class="muted">${desc}</small></a>`).join('')}</div>`,'저장소 Module H 및 현행 법제처 국가법령정보센터 조문 기준. 시행일·경과조치와 상품별 적용범위를 확인하세요.')}${panel('공공 통계 · 어디서 확인할까?',`<div style="display:grid;gap:18px">${[
 ['FISIS 금융통계정보시스템','재무·차입·이자손익·NCR·레버리지','https://fisis.fss.or.kr/'],['ECOS 한국은행 경제통계','기준금리·CD·CP · 자금순환(281Y002) · 국민대차대조표(291Y505)','https://ecos.bok.or.kr/'],['국가데이터처 KOSIS · 가계금융복지조사','가구 순자산 분위별 실물·금융자산 분포(ECOS 903Y212)','https://kosis.kr/'],['금융투자협회 채권정보센터','채권수익률·시장금리','https://www.kofiabond.or.kr/'],['통합연금포털','퇴직연금 통계·상품 조건','https://100lifeplan.fss.or.kr/'],['신용보증기금','P-CBO 보증·상품 구조','https://www.kodit.co.kr/']
 ].map(([title,desc,url])=>`<a href="${url}" target="_blank" rel="noopener" style="display:block"><b>${title} ↗</b><br><small class="muted">${desc}</small></a>`).join('')}</div>`,'기관 포털 연결이며 해당 수치를 직접 증명하는 원장 URL은 아닙니다.')}</div>`+
 panel('통계표 코드와 사용 범위',table(['통계 코드','사용 내용','계정 · 원천 범위'],[['SA047','가계·소호·법인 원화대출','FISIS 4대 은행 및 시중·지방은행 12곳 · 가계 B, 소호 A20, 법인 A−A20'],['SF304','자산·자기자본','FISIS 전사 별도'],['SF307','순영업수익·판관비·당기순이익','FISIS 전사 별도 (일부 DART 연결 병기)'],['SF325','차입부채·발행어음 A13','FISIS 전사 / 어음 항목 분리'],['SF324','고객예수금','FISIS 고유 차입과 분리'],['SF321','이자수익·이자비용·수단별 실효금리','FISIS 전사 / 어음 이자 항목 분리'],['SF408 / SF308','연결 / 개별 NCR','FISIS 전사 자본적정성'],['SF331 / SF209','레버리지 / 유동성','FISIS 전사 규제비율'],['ECOS 281Y002','분기별 금융자산·부채 잔액표 (2019.4Q~2026.2Q)','한국은행 자금순환 S14(가계·비영리) · S11(비금융법인)'],['ECOS 291Y505 / 200Y113','제도부문별 국민대차대조표 · 명목 GDP (2020~2025)','한국은행·국가데이터처 연간 실물+금융 총자산'],['ECOS 903Y212 / 902Y016','가계금융복지조사 분위별 자산 · 주요국 명목 GDP','국가데이터처 연례 가구조사 · OECD/WB 국제통계'],['Fed Z.1 / ONS / BOJ / NBS·PBOC','미·영·일·중 가계 대차대조표 및 자금순환','각국 중앙은행·통계청 공표 및 BOJ·NIFD·Allianz 국제비교']]),'제공 기획서 Module B, E, F, H 및 FISIS·ECOS·주요국 중앙은행 원장 보강. 전사 판관비·충당금·고정이하비율은 상품별 수익성에 임의 배분하지 않습니다.')+next('map','전체 흐름으로 돌아가기');}
export function bindDetail(id,D,onNavigate=tab=>{location.hash=tab;}){
 if(id==='pnl'){document.querySelectorAll('[data-pnl-firm]').forEach(el=>el.addEventListener('click',()=>{setExplorerFirmByName(D,el.dataset.pnlFirm);onNavigate('ib-funding');}));bindRegulatoryCompliancePanel(D);}
 if(id==='ima-maturity')document.querySelectorAll('[data-maturity]').forEach(el=>el.addEventListener('click',()=>{document.querySelectorAll('[data-maturity]').forEach(x=>x.classList.toggle('active',x===el));const t=D.imaTranchesKis.find(t=>t.maturity===el.dataset.maturity);document.getElementById('maturity-detail').innerHTML=t?`<b>${t.maturity.replace('-','.')} · ${t.tranche} · ${f(t.amountTril)}조 원 (${t.sharePct}%)</b><p>${t.note}. 회수 예정 현금흐름과 지급 약정을 대조하세요.</p>`:'<b>2028.01 · 제공된 초기 4개 회차 중 만기 해당 없음</b><p>해당 월의 전체 시장 상환액이 0이라는 의미는 아닙니다.</p>';}));
 if(id==='ima-maturity'){bindIma3FirmsComparisonPanel(D);bindImaPayoffPanel();bindImaOldNcr();}
 if(id==='ib-funding')bindIbSynchronizedExplorer(D,onNavigate);
 if(id==='kis-mirae')document.querySelectorAll('[data-ledger]').forEach(el=>el.addEventListener('click',()=>{document.querySelectorAll('[data-ledger]').forEach(x=>x.classList.toggle('active',x===el));document.getElementById('ledger-detail').innerHTML=ledger(D,el.dataset.ledger);}));
 if(id==='rate-response')return bindRateResponseReport(D);
 if(id==='risk-agenda')return bindAgenda();
 if(id==='risk-review')return bindReview();
 if(id==='cash-buffer')return bindCashBufferReport(D);
 if(id==='dealer-risk')return bindDealerRisk();
 if(id==='note-alm')return bindNoteAlm(D.rateResponseEvidence);
 if(id==='trading-funds')return bindTradingFunds();
 if(id==='pension-risk'){
 const fiveRiskOrder=['venture-sourcing','funding-competition','ima-maturity','capital-efficiency','asset-concentration'];
 const sixRiskOrder=['venture-sourcing','funding-competition','bear-flattening','ima-maturity','capital-efficiency','asset-concentration'];
 let saved={};
 try {
   const val=JSON.parse(localStorage.getItem('ima-risk-checks')||'null');
   if(Array.isArray(val)){
     const order=val.length===6?sixRiskOrder:fiveRiskOrder;
     saved=Object.fromEntries(order.map((key,i)=>[key,val[i]===true]));
   }else if(val?.version===2&&val.checked&&typeof val.checked==='object'&&!Array.isArray(val.checked)){
     saved={...val.checked};
   }
   if(saved['rate-env-response']===undefined){
     saved['rate-env-response']=saved['funding-competition']===true||saved['bear-flattening']===true;
   }
 }catch{}
 const checks=[...document.querySelectorAll('[data-check]')];const update=()=>{document.getElementById('risk-progress').textContent=`${checks.filter(x=>x.checked).length} / ${checks.length} 점검`;try{localStorage.setItem('ima-risk-checks',JSON.stringify({version:2,checked:Object.fromEntries(checks.map(x=>[x.dataset.check,x.checked]))}));}catch{document.getElementById('risk-progress').title='이 브라우저에서 저장을 지원하지 않습니다.';}};
 checks.forEach(el=>{el.checked=saved[el.dataset.check]===true;el.addEventListener('change',update);});update();
 document.querySelectorAll('[data-risk]').forEach(el=>el.addEventListener('click',()=>{document.querySelectorAll('[data-risk]').forEach(x=>x.classList.toggle('active',x===el));document.querySelectorAll('[data-risk-row]').forEach(x=>x.hidden=el.dataset.risk!=='all'&&x.dataset.riskRow!==el.dataset.risk);}));
 document.getElementById('reset-checks').addEventListener('click',()=>{checks.forEach(x=>x.checked=false);update();});
 }
}

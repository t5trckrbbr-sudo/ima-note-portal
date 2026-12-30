import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {riskByline} from '../public/risk-byline.js';
import {renderCashBufferReport} from '../public/cash-buffer.js';
import {currentBuffer, dailyFunding, decemberFunding} from '../public/rate-response.js';

const read = name => readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const D=JSON.parse(read('data.json'));
const list=renderDetail('pension-risk',D);
const html=renderDetail('cash-buffer',D);
const title='현금성자산 비중에 대한 이론적·케이스 분석';
const text=html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
const has=(source,items)=>items.forEach(item=>assert.ok(source.includes(item),item));

test('Cash buffer has matching author and date on the report and checklist, preserving all previous IDs',()=>{
  const ids=[...list.matchAll(/data-risk-id="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids,['risk-agenda','venture-sourcing','rate-env-response','cash-buffer-analysis','note-alm','dealer-risk','trading-funds','ima-maturity','capital-efficiency','asset-concentration']);
  has(list,['전체 10','높음 3','보통 2','검토안 5','href="#venture-plan"','href="#rate-response"','href="#trading-funds"']);
  const row=list.split('data-risk-id="cash-buffer-analysis"')[1].split('</article>')[0];
  has(row,[title,'href="#cash-buffer"','이론 · 케이스 분석 보고서 열기 →','data-check="cash-buffer-analysis"','href="#rate-response"','?q=guide-demand-note-cash-buffer#questions']);
  const status='<span class="cb-review-status">검토중</span>';
  assert.equal(list.split(status).length,4);
  assert.ok(row.includes(status));
  assert.ok(html.split('</h1>')[1].trimStart().startsWith(status));
  assert.ok(html.includes('아직 확정되지 않았습니다'));
  const credit=riskByline('cash-buffer-analysis');
  has(credit,['작업자 <b>황승태</b>','작성일 <time datetime="2026-12-16">2026.12.16</time>']);
  for(const part of [row,html]) {
    assert.equal(part.split(credit).length,2);
    assert.doesNotMatch(part,/이정규/);
  }
});

test('Search and report map keep the parent nav and the existing STEP 07 deep link distinct',()=>{
  const app=read('app.js');
  has(app,["['cash-buffer', '"+title+"']","isReport?'pension-risk':id","['cash-buffer','#rr-sec-6']",'routeCleanup=bindDetail(id,D,navigateTo)']);
  const result=app.split('\n').find(line=>line.includes("id:'cash-buffer'"));
  has(result,[title,'뱅크런','지급준비율','LCR','HQLA','MMF','Miller-Orr','Diamond-Dybvig','SVB','국고채 RP','외화국채']);
  assert.doesNotMatch(app.match(/const nav=\[.*?\];/)[0],/cash-buffer/);
  const rate=renderDetail('rate-response',D);
  const links=rate.split(/data-rr-panel="\d+"/).map((s,i)=>s.includes('href="#cash-buffer"')?i:0).filter(Boolean);
  assert.deepEqual(links,[7,8]);
  has(html,['href="?view=quarterly-funding#rate-response"','href="?view=cash-buffer#rate-response"','href="?view=daily-outflow#rate-response"','href="#rate-response"','href="#pension-risk"']);
  has(read('index.html'),['href="cash-buffer.css"']);
});

test('Six sections share continuous and slide controls with one overview and six accessible case panels',()=>{
  assert.equal(html,renderCashBufferReport(D));
  assert.equal((html.match(/<h1>/g)||[]).length,1);
  has(html,[title,'스토리라인 연속 보기','슬라이드 넘겨보기 (1장씩)','id="rr-slide-count"','01 제도·규제 비교','06 점검항목·원자료']);
  for (const attribute of ['data-rr-step','data-rr-panel']) {
    assert.deepEqual([...html.matchAll(new RegExp(attribute+'="([0-9]+)"','g'))].map(m=>Number(m[1])),[0,1,2,3,4,5]);
  }
  assert.equal(html.match(/<svg /g).length,2);
  assert.deepEqual([...html.matchAll(/data-cb-case="([A-F])"/g)].map(m=>m[1]),[...'ABCDEF']);
  for(const key of 'ABCDEF') {
    has(html,[`aria-controls="cb-choice-${key}"`,`aria-labelledby="cb-tab-${key}"`,'Case '+key,`<th scope="row">${key} ·`]);
  }
  assert.equal(html.match(/role="tabpanel"[^>]+ hidden/g).length,5);
  assert.equal(html.match(/data-cb-check/g).length,6);
  has(text,['원화 10% 유지','국고채·통안채','6~8%','12~15%','T-2','7~7.5%','2.5~3%p','8~10%','Green','Yellow','Red','CP−CD','선결 검증 데이터']);
  assert.doesNotMatch(html+renderCashBufferReport({}),/NaN|undefined|#null|Infinity|상사 설득|보수적 반대 돌파|굳이|퇴로|플랜 B|기싸움/);
});

test('Distinct legal denominators, historical dates, haircut scope and primary sources are present',()=>{
  const book=JSON.parse(read('regulations.json'));
  for (const number of ['제4-102조의8','제5-23조의2','제7-16조']){
    assert.ok(book.articles.some(a=>a.number===number && a.source==='regulation' && a.text));
    has(html,[`href="?q=${number}#regulations"`]);
  }
  has(text,['한국은행법 제55·56·58조','≥100%','커미티드라인','Rule 2a-7','1영업일','7영업일','집합투자재산',
    '1906년','1913.12.23','중앙준비도시 18%','준비도시 15%','지방은행 12%','1917년 6월','13% / 10% / 7%',
    'Charles Goodhart (2008)','역 앞의 마지막 택시','2020.03.26','$18.1B → $2.0B','Reserve Primary','3,000억 달러',
    '94%','$42B','$100B','인출 요청이 대기','약 85%','2024.04.02','10% → 25%','30% → 50%',
    'Diamond-Dybvig','Goldstein-Pauzner','Miller-Orr','Z − L = (3bσ² / 4i)','1/3','3~5%','≥10%','40%',
    'BCBS 238','ALA Option 2','각주 29','최대 25%','초과분 최소 8%','BCBS 248','T+0','T+1~2','T+3~30']);
  has(html,['www.bok.or.kr','law.go.kr','www.bis.org','bcbs238','monitoring-tools-intraday-liquidity-management.pdf','www.sec.gov','svb-review-20230428.pdf','www.bankofengland.co.uk','2026년 3분기 별도 자기자본은 13.55조 원']);
  const urls=[...html.matchAll(/href="(https:[^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')));
  assert.ok(urls.length>=30);
  assert.equal(new Set(urls.map(u=>u.href)).size,urls.length);
});

test('Daily, point-in-time and quarterly measurements stay distinct from the 25 trillion KRW example',()=>{
  assert.equal(dailyFunding.absolute.count,335);
  assert.equal(dailyFunding.decreases.count,112);
  assert.deepEqual(decemberFunding,{noteTril:25,demandPct:47,fxDepositEok:136,fxBondEok:11157});
  assert.deepEqual(currentBuffer(),{demandTril:11.75,totalEok:11750,fxEok:3525,krwEok:8225,holdingsEok:11293});
  has(text,['335건','112일','−4,002억 원','−1조 1,656억 원','−2조 307억 원','−2조 3,751억 원','1조 1,157억 원',
    '136억 원','2024Q1 67% → 2026Q4 46% 잠정','11월 말·12월 10일','각각 47%','25조 원 가정','1조 1,750억 원','8,225억 원','3,525억 원']);
  const series=[...html.matchAll(/class="cb-quarter[^"]*">\s*<div><i style="height:(\d+)%"/g)].map(m=>+m[1]);
  assert.deepEqual(series,D.rateResponseEvidence.kisQuarterlyFunding.map(q=>q.demandSharePct));
  const changed=structuredClone(D);
  changed.rateResponseEvidence.kisQuarterlyFunding[0].demandSharePct=65;
  changed.promNoteDart202609.find(f=>f.firm==='한국투자증권').equityTril=13.57;
  has(renderDetail('cash-buffer',changed),['2024Q1 65%','13.57조 원']);
});

test('December ALM proposal distinguishes the interim KRW buffer from conditional FX recognition',()=>{
  has(text,['2026.12.17','수시물의 10%로 잠정 유지','1년물 일부는 60~90일물','수시물과 90일물의 고시금리가 같다면','외화국채 인정은 보류','차환에 실패','확정 정책이나 검증된 최적값은 아닙니다']);
  has(renderDetail('rate-response',D),['장중 지급능력 검증까지 외화국채 인정을 보류']);
});

test('ALM comparisons use different horizons, eligible balances and KRW stress assumptions',()=>{
  const interest=10000*(.0415-.031);
  has(text,[(interest*90/365).toFixed(2)+'억 원',...[0,10].map(cost=>((4.15*365-3.1*90-cost*365/100)/275).toFixed(2)+'%'),
    '5bp +60 +1.25','7bp +58 −24.25','10번째 11,656 +94 −3,431','최대 23,751 −12,001 −15,526',
    '연 141억 원','연 180억 원','60.6%','HSBC Holdings','178.7%','만기 단축을 멈추는 조건']);
  assert.equal((html.match(/https:\/\/consensus.app\/papers\//g)||[]).length,5);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderDetail} from '../public/details.js';

const D=JSON.parse(fs.readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));

test('The five risks retain the existing checkbox and the Q&A alongside the two reports',()=>{
  const risk=renderDetail('pension-risk',D);
  assert.equal(risk.match(/data-risk-row=/g).length,5);
  const first=risk.split('data-risk-id="venture-sourcing"')[1].split('</article>')[0];
  for(const href of ['#venture-plan','#invest','?q=guide-sizing-growth#questions'])assert(first.includes(`href="${href}"`));
  assert(first.includes('data-check="venture-sourcing"'));
  assert.match(risk,/href="#rate-response"/);
  assert.match(renderDetail('rate-response',D),/href="#venture-plan"/);
});

test('The memo keeps one regulatory example and removes the previous scenario lab',()=>{
  const html=renderDetail('venture-plan',D);
  assert.match(html,/직전 분기 말 발행어음·IMA 합산 잔액/);
  assert.match(html,/다음 분기 초에 빠져도/);
  assert.match(html,/3월 말 계획 대비[\s\S]*1조 원 축소[\s\S]*2027년 의무비율[\s\S]*× 20%[\s\S]*2분기 모험자본 여유[\s\S]*2,000억 원 확보/);
  assert.match(html,/모험자본 인정잔액이 같으면/);
  assert.doesNotMatch(html,/<input|data-rr-|data-vp-|vp-focus|잔류율|손익분기|부족액|3,500억|xlsx|NaN|undefined/);
  assert.match(html,/제4-102조의10#regulations/);
  assert.match(html,/https:\/\/www\.fsc\.go\.kr\/po040200\/85726/);
});

test('Proposal couples liquidity relief with quarter-end control of new funding and preserves rollover',()=>{
  const html=renderDetail('venture-plan',D);
  assert.match(html,/당일 지급 여력과 총 완충 규모를 유지[\s\S]*적격 외화국채/);
  assert.match(html,/현업에 요청[\s\S]*만기 차환은 유지[\s\S]*신규 특판과 IMA 추가 회차/);
  assert.match(html,/href="\?view=cash-buffer#rate-response"/);
  const list=renderDetail('pension-risk',D);
  assert.match(list,/현업 협의안/);
  assert.doesNotMatch(list,/이연 손익|가정을 바꿔가며/);
  assert.doesNotMatch(renderDetail('sources',D),/분기별 수신 계획과 산정 근거/);
});

test('The brief retains two handouts and removes the archived scenario workbook from the site',()=>{
  const html=renderDetail('venture-plan',D);
  for (const name of ['venture-plan-2027.pdf','venture-plan-2027.pptx']){
    assert.ok(html.includes('./'+name));
    assert.ok(fs.statSync(new URL('../public/'+name,import.meta.url)).size>10000);
  }
  assert.equal(fs.existsSync(new URL('../public/venture-scenarios-2027.xlsx',import.meta.url)),false);
});

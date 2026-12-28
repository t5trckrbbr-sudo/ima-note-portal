import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {compareTerms} from '../public/note-alm.js';
import {reviewStatus} from '../public/risk-byline.js';

const html = renderDetail('note-alm',{});
const list = renderDetail('pension-risk',{});
const source = file => readFileSync(new URL('../public/'+file,import.meta.url),'utf8');

test('ALM is a separate review item and searchable report with two questions',()=>{
  const row = list.match(/<article data-risk-row="검토안" data-risk-id="note-alm".*?<\/article>/s)[0];
  for(const text of ['발행어음 ALM','성과급','1년물',reviewStatus]) {
    assert.ok(row.includes(text),text);
    assert.ok(html.includes(text),text);
  }
  assert.equal(list.match(/data-check="note-alm"/g).length,1);
  assert.match(row,/href="#note-alm"/);
  assert.match(source('app.js'),/\['note-alm', '발행어음 ALM/);
  assert.match(source('app.js'),/내부이전금리.*id:'note-alm'/);
  assert.match(source('index.html'),/href="note-alm.css"/);
  assert.equal(html.match(/data-rr-panel=/g).length,2);
  assert.equal(html.match(/data-rr-step=/g).length,2);
  for(const link of ['#pension-risk','#cash-buffer','?view=funding-mix#rate-response','?view=daily-outflow#rate-response']) {
    assert.ok(html.includes('href="'+link+'"'));
  }
  assert.doesNotMatch(html,/NaN|undefined|\.pptx|\.xlsx|file:\/\//);
});

test('Income allocation is distinguished from the hypothetical bonus change and FTP assumption',()=>{
  for(const text of ['가상 비교','800억 원','830억 원','130억 원','30억 원이 더 남는다','3.10% + 0.45%p = 3.55%','45bp는 검증','2026.11.30','60~90일물','고시금리가 같다면','ΔNII','ΔEVE']) {
    assert.ok(html.includes(text),text);
  }
});

test('Fixed funding volume, separate interest and non-renewal stresses, no rounding before comparison',()=>{
  const base=compareTerms(100,60);
  assert.equal(base.annualSaving,2.5);
  assert.equal(base.incomeChange.toFixed(2),'-2.71');
  assert.equal(base.extraOutflow,400);
  assert.deepEqual(compareTerms(0,100),{annualSaving:2.5,incomeChange:2.5,extraOutflow:0});
  assert.equal(compareTerms(100,0).incomeChange,base.incomeChange);
  assert.equal(compareTerms(200,60).extraOutflow,400);
  assert.ok(compareTerms(48,60).incomeChange>0 && compareTerms(49,60).incomeChange<0);
  assert.ok(html.includes('−2.71억 원') && html.includes('400억 원'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail, bindDetail} from '../public/details.js';
import {tables, paragraphs} from '../public/trading-funds-data.js';

const markup=renderDetail('trading-funds',{});
const list=renderDetail('pension-risk',{});
const asset=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('Trading funds are one review topic in the existing risk list and share its navigation',()=>{
  const app=asset('app.js');
  assert.doesNotMatch(app.match(/const nav=\[.*?\];/)[0],/trading-funds/);
  assert.match(app,/const riskReports = new Map\(\[[\s\S]*?'trading-funds'/);
  assert.match(app,/isReport\?'pension-risk':id/);
  assert.match(app,/트레이딩성 펀드.+id:'trading-funds'/);
  assert.equal(list.match(/data-check="trading-funds"/g).length,1);
  assert.match(list,/전체 10.+높음 3.+보통 2.+검토안 5/);
  const entry=list.split('data-risk-id="trading-funds"')[1].split('</article>')[0];
  assert.match(entry,/href="#trading-funds"/);
  assert.doesNotMatch(entry,/null|undefined|#questions|#rate-response/);
  assert.match(markup,/href="#pension-risk"/);
  assert.doesNotMatch(markup,/NaN|undefined|#null|\.docx|file:\/\//);
});

test('Saved checklist keys retain their meaning when a new topic is inserted',()=>{
  const checks=[...list.matchAll(/data-check="([^"]+)"/g)].map(m=>({dataset:{check:m[1]},addEventListener(){}}));
  const progress={addEventListener(){}};
  let state=JSON.stringify({version:2,checked:{'rate-env-response':true,'asset-concentration':true,'ima-maturity':true}});
  globalThis.document={querySelectorAll:sel=>sel==='[data-check]'?checks:[],getElementById:()=>progress};
  globalThis.localStorage={getItem:()=>state,setItem:(_,v)=>{state=v;}};
  try {
    bindDetail('pension-risk',{});
    assert.equal(progress.textContent,'3 / 10 점검');
    assert.deepEqual(checks.filter(c=>c.checked).map(c=>c.dataset.check),['rate-env-response','ima-maturity','asset-concentration']);
    assert.equal(JSON.parse(state).checked['trading-funds'],false);
    state='[false,true,false,true,false,true]';
    bindDetail('pension-risk',{});
    assert.equal(JSON.parse(state).checked['trading-funds'],false);
    assert.equal(JSON.parse(state).checked['ima-maturity'],true);
  } finally {
    delete globalThis.document;
    delete globalThis.localStorage;
  }
});

test('Original order, all 19 tables, grouped headers, appendices and NAV image survive rendering',()=>{
  const ids=[...markup.matchAll(/data-tf-table="(\d+)"/g)].map(m=>Number(m[1]));
  assert.deepEqual(ids,Array.from({length:19},(_,i)=>i+1));
  assert.deepEqual([...markup.matchAll(/<h2 [^>]+>([^<]+)/g)].map(m=>m[1]),[1,15,19,35,47,56,89,96,103].map(i=>paragraphs[i]));
  assert.equal(markup.match(/data-rr-panel=/g).length,9);
  assert.equal(markup.match(/data-rr-step=/g).length,9);
  assert.equal(markup.match(/<tr /g).length,Object.values(tables).reduce((n,rows)=>n+rows.length,0));
  assert.equal(markup.match(/<\/(?:th|td)>/g).length,3124);
  assert.equal(markup.match(/colspan="4"/g).length,7);
  assert.equal(markup.match(/rowspan="8"/g).length,2);
  assert.match(markup,/img src="trading-nav.png" alt="[^"]+"/);
  assert.match(asset('index.html'),/href="trading-funds.css"/);
  const css=asset('trading-funds.css');
  for(const selector of ['.tf-title','.tf-balance','.tf-profit','.tf-exposure','.tf-table','.tf-scroll','@container tf'])assert.ok(css.includes(selector));
});

test('Balances, period P&L and proposed review thresholds are tied to the original observations',()=>{
  const figs=[...markup.matchAll(/<figure [^>]+>([\s\S]+?)<\/figure>/g)].map(m=>m[1]);
  assert.equal(figs.length,5);
  assert.match(figs[0],/2026\.09[\s\S]+5,968[\s\S]+10\.1%[\s\S]+21\.0%/);
  assert.match(figs[2],/2026년 3분기[\s\S]+-193\.2[\s\S]+\+60\.9[\s\S]+-132\.2/);
  assert.doesNotMatch(figs[2],/-133\.0/);
  assert.equal(figs[3].match(/tf-value tf-over/g).length,3);
  assert.deepEqual([...figs[3].matchAll(/tf-value tf-over[\s\S]*?<b>([^<]+)/g)].map(m=>m[1]),['6.77','3.43','70%']);
  assert.match(figs[4],/직전 3개월간 2\.5% 이상 하락한 지수가 2개 이상[\s\S]+연초 이후 5% 이상 하락/);
  for(const text of ['리스크관리부 검토안','작성일 <time datetime="2026-12-14">2026.12.14</time>','USD 30mil','Low Tier 비중 60% 초과','투자 금액의 10%','투자 금액의 15%','청산 유예 가능','운용 본부장의 승인']) assert.ok(markup.includes(text),text);
});

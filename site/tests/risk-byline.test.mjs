import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {riskByline} from '../public/risk-byline.js';

const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));
const list=renderDetail('pension-risk',data);
const articles=[...list.matchAll(/<article data-risk-row="[^"]+" data-risk-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
const bylines=html=>html.match(/<small class="risk-byline">[\s\S]*?<\/small>/g)||[];

test('Only the seven attributed reports display author and writing date',()=>{
  assert.equal(articles.length,10);
  assert.equal(bylines(list).length,7);
  const noReport=['ima-maturity','capital-efficiency','asset-concentration'];
  assert.deepEqual(articles.filter(([,topic])=>noReport.includes(topic)).map(([,topic])=>topic),noReport);
  for(const [,topic,html] of articles){
    const entries=bylines(html);
    if (noReport.includes(topic)) {
      assert.equal(entries.length,0,topic);
      assert.equal(riskByline(topic),'');
      assert.doesNotMatch(html,/작성자|작업자|작성일|이정규|황승태|2026\.12\.(14|16)/);
      assert.ok(html.includes(`data-check="${topic}"`));
      assert.match(html,/관련 데이터 확인/);
      continue;
    }
    assert.equal(entries.length,1,topic);
    const date=topic==='dealer-risk'?'2026-12-30':topic==='note-alm'?'2026-12-28':topic==='risk-agenda'?'2025-12-29':topic==='cash-buffer-analysis'?'2026-12-16':'2026-12-14';
    const author=['dealer-risk','note-alm'].includes(topic)?'ChatGPT':topic==='trading-funds'?'이정규':'황승태';
    assert.equal(entries[0],`<small class="risk-byline"><span>작성일 <time datetime="${date}">${date.replaceAll('-', '.')}</time></span><span>작업자 <b>${author}</b></span></small>`,topic);
    assert.ok(html.indexOf('</label>') < html.indexOf(entries[0]));
    assert.ok(html.indexOf(entries[0]) < html.indexOf('<p>'));
  }
  assert.equal(riskByline('new-topic'),'');
});

test('Each attributed report repeats the corresponding checklist byline in the heading',()=>{
  const reports=new Map([['risk-agenda','risk-agenda'],['venture-sourcing','venture-plan'],['rate-env-response','rate-response'],['cash-buffer-analysis','cash-buffer'],['note-alm','note-alm'],['dealer-risk','dealer-risk'],['trading-funds','trading-funds']]);
  for(const [topic,route] of reports){
    const row=articles.find(([,id])=>id===topic)[2];
    const report=renderDetail(route,data);
    const entries=bylines(report);
    assert.equal(entries.length,1);
    assert.deepEqual(entries,bylines(row));
    assert.ok(report.indexOf('</h1>') < report.indexOf(entries[0]));
    assert.ok(report.indexOf(entries[0]) < report.indexOf('<h2'));
    if(route==='trading-funds')assert.equal(report.match(/2026\.12\.14/g).length,1);
  }
});

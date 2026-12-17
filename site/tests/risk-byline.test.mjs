import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {riskByline} from '../public/risk-byline.js';

const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));
const list=renderDetail('pension-risk',data);
const articles=[...list.matchAll(/<article data-risk-row="[^"]+" data-risk-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
const bylines=html=>html.match(/<small class="risk-byline">[\s\S]*?<\/small>/g)||[];

test('Only the five attributed reports display author and writing date',()=>{
  assert.equal(articles.length,8);
  assert.equal(bylines(list).length,5);
  const noReport=['ima-maturity','capital-efficiency','asset-concentration'];
  assert.deepEqual(articles.filter(([,topic])=>noReport.includes(topic)).map(([,topic])=>topic),noReport);
  for(const [,topic,html] of articles){
    const entries=bylines(html);
    if (noReport.includes(topic)) {
      assert.equal(entries.length,0,topic);
      assert.equal(riskByline(topic),'');
      assert.doesNotMatch(html,/작성자|작성일|이정규|황승태|2026\.12\.(14|16)/);
      assert.ok(html.includes(`data-check="${topic}"`));
      assert.match(html,/관련 데이터 확인/);
      continue;
    }
    assert.equal(entries.length,1,topic);
    assert.ok(entries[0].includes(`작성자 <b>${topic==='trading-funds'?'이정규':'황승태'}</b>`),topic);
    const date=topic==='cash-buffer-analysis'?'2026-12-16':'2026-12-14';
    if(topic==='risk-agenda')assert.match(entries[0],/작업일 <time datetime="2025-12-29">2025년 12월 29일/);
    else assert.ok(entries[0].includes(`작성일 <time datetime="${date}">${date.replaceAll('-', '.')}</time>`),topic);
    assert.ok(html.indexOf('</label>') < html.indexOf(entries[0]));
    assert.ok(html.indexOf(entries[0]) < html.indexOf('<p>'));
  }
  assert.equal(riskByline('new-topic'),'');
});

test('Each attributed report repeats the corresponding checklist byline in the heading',()=>{
  const reports=new Map([['risk-agenda','risk-agenda'],['venture-sourcing','venture-plan'],['rate-env-response','rate-response'],['cash-buffer-analysis','cash-buffer'],['trading-funds','trading-funds']]);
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

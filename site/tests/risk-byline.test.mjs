import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderDetail} from '../public/details.js';
import {riskByline} from '../public/risk-byline.js';

const data=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url),'utf8'));
const list=renderDetail('pension-risk',data);
const articles=[...list.matchAll(/<article data-risk-row="[^"]+" data-risk-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
const bylines=html=>html.match(/<small class="risk-byline">[\s\S]*?<\/small>/g)||[];

test('All six checklist topics have the requested author and a single fixed writing date',()=>{
  assert.equal(articles.length,6);
  for(const [,topic,html] of articles){
    const entries=bylines(html);
    assert.equal(entries.length,1,topic);
    assert.ok(entries[0].includes(`작성자 <b>${topic==='trading-funds'?'이정규':'황승태'}</b>`),topic);
    assert.ok(entries[0].includes('작성일 <time datetime="2026-12-14">2026.12.14</time>'));
    assert.ok(html.indexOf('</label>') < html.indexOf(entries[0]));
    assert.ok(html.indexOf(entries[0]) < html.indexOf('<p>'));
  }
  assert.equal(riskByline('new-topic'),'');
});

test('All three linked reports repeat the corresponding checklist byline in the heading',()=>{
  const reports=new Map([['venture-sourcing','venture-plan'],['rate-env-response','rate-response'],['trading-funds','trading-funds']]);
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

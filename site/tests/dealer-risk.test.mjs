import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDetail} from '../public/details.js';
import {reviewStatus,riskByline} from '../public/risk-byline.js';

const report=renderDetail('dealer-risk',{});
const alm=renderDetail('note-alm',{});
const list=renderDetail('pension-risk',{});

test('The crisis analysis and ALM keep distinct review flags, credits and references',()=>{
  assert.equal(list.match(/data-check=/g).length,10);
  assert.ok(list.indexOf('data-check="dealer-risk"')>list.indexOf('data-check="note-alm"'));
  for(const [key,html] of [['dealer-risk',report],['note-alm',alm]]){
    const row=list.split('data-risk-id="'+key+'"')[1].split('</article>')[0];
    assert.ok(row.includes(reviewStatus));
    assert.ok(html.includes(reviewStatus));
    assert.ok(html.includes(riskByline(key)));
    assert.ok(row.includes('href="#'+key+'"'));
  }
  for(const href of ['#dealer-risk','?view=ks-test#dealer-risk','?view=alm-cases#dealer-risk']){
    assert.ok(alm.includes('href="'+href+'"'));
  }
  assert.ok(report.includes('href="?view=alm-crisis#note-alm"'));
  assert.doesNotMatch(alm,/id="alm-cases"/);
});

test('Six linked panels separate the case library, KIS disclosures, assumptions and decisions',()=>{
  const ids=['ks-path','alm-cases','ks-book','ks-test','ks-policy','ks-sources'];
  for (const name of ['data-rr-panel','data-rr-step']){
    assert.deepEqual([...report.matchAll(new RegExp(name+'="([0-9]+)"','g'))].map(m=>Number(m[1])),[0,1,2,3,4,5]);
  }
  for(const id of ids)assert.equal(report.split('id="'+id+'"').length,2,id);
  for(const token of ['20261113001340','rs20261218-18.pdf','2026년 9월 말','124.49조 원','13.55조 원','3.3682조 원','양호','가상','부도 확률','실제 이행액','중복 부과']){
    assert.ok(report.includes(token),token);
  }
  assert.doesNotMatch(report,/NaN|undefined|\.xlsx|\/workspace\//);
});

test('ALM digest agrees with the recalculable base case and financing comparisons',()=>{
  assert.equal(report.match(/data-ks="/g).length,11);
  for (const token of ['4.4917','4.6557','5.2555','6.7520','−9,940','−701','+8,538','0원'])assert.ok(report.includes(token),token);
  for (const token of ['4.49조 원','2.84조 원','30.8%','701억 원','8,538억 원','5,000억 원','2,500억 원']){
    assert.ok(report.includes(token)||report.includes(token.replace('억 원','')),token);
    assert.ok(alm.includes(token),token);
  }
});

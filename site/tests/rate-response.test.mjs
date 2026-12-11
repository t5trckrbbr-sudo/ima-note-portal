import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderDetail } from '../public/details.js';
import {
  RATE_RESPONSE_DEFAULTS,
  computeRateResponseSim,
  renderRateResponseReport
} from '../public/rate-response.js';

const D = JSON.parse(fs.readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'));

test('Risk Check (#pension-risk) merges funding competition & bear flattening into a single item routing to #rate-response', () => {
  const html = renderDetail('pension-risk', D);
  assert(html.includes('전체 5'));
  assert(html.includes('높음 3'));
  assert(html.includes('보통 2'));
  assert(html.includes('0 / 5 점검'));
  assert(html.includes('data-risk-id="rate-env-response"'));
  assert(html.includes('금리 환경에 따른 대응'));
  assert(html.includes('href="#rate-response"'));
  assert(html.includes('금리 환경 대응 보고서 열기 →'));
  assert(!html.includes('data-risk-id="funding-competition"'));
  assert(!html.includes('data-risk-id="bear-flattening"'));
  assert(!html.includes('?q=#rate-response#questions'));
  assert.doesNotMatch(html, /\b(?:undefined|NaN)\b/);
});

test('#rate-response storyline report renders all 9 steps, 2027 89T forecast competition, bank corporate flows, and controls cleanly', () => {
  const html = renderDetail('rate-response', D);
  assert.equal(html, renderRateResponseReport(D));
  assert(html.includes('id="rate-response-report"'));
  assert.equal((html.match(/data-rr-panel="/g) || []).length, 9);
  for (const token of [
    '기준금리 3.25%',
    '+29.7%',
    '61.33조',
    '89.0조',
    '+26.76조',
    '+17.74조',
    '66.3%',
    '78.4%',
    '개인사업자 제외',
    '판정: 시간이 걸림',
    '판정: 추가 이익 0원',
    '?q=제4-102조의8#regulations',
    'href="#pension-risk"'
  ]) {
    assert(html.includes(token), `missing token: ${token}`);
  }
  assert.doesNotMatch(html, /\b(?:undefined|NaN)\b/);
});

test('computeRateResponseSim calculates demand shift and foreign sovereign 3% buffer recognition accurately', () => {
  const base = computeRateResponseSim();
  assert.equal(base.totalTril, RATE_RESPONSE_DEFAULTS.totalNoteTril);
  assert.equal(base.targetDemandTril.toFixed(3), '14.682');
  assert.equal(Math.round(base.fxRecognizedEok), 4405);
  assert.equal(base.netShiftWeightedEok.toFixed(1), '178.7');
  assert.equal(base.netShiftOneYrEok.toFixed(1), '269.2');
  assert.equal(base.fxAddonEok.toFixed(1), '44.0');
  assert.equal(base.combinedWeightedEok.toFixed(1), '222.8');
  assert.equal(base.combinedOneYrEok.toFixed(1), '313.2');

  const custom = computeRateResponseSim({
    totalNoteTril: 24.47,
    baseDemandPct: 50,
    targetDemandPct: 55,
    bufferTotalPct: 10,
    fxCapPct: 3,
    fxPickupBp: 100
  });
  assert.equal(Math.round(custom.fxRecognizedEok), 4038);
  assert.equal(custom.combinedWeightedEok.toFixed(1), '129.7');
  assert.equal(custom.combinedOneYrEok.toFixed(1), '175.0');
});

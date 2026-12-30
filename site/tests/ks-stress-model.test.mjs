import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,simulate} from '../public/ks-stress-model.js';

const near = (actual,expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual+' vs '+expected);

test('KIS cumulative payments agree with the September 2026 KRW stress workbook',()=>{
  const result = simulate();
  assert.deepEqual(result,simulate(defaults));
  assert.deepEqual(result.periods.map(p=>p.day),[1,10,30,90]);
  // 지급시험 6~17행. 엑셀에 저장한 소수 비율은 화면과 같은 % 단위로 비교한다.
  const expected = {
    need:[4.4917247297,4.6556837297,5.2555147297,6.7520070297],
    additional:[2.8418098397,3.0057688397,3.6055998397,5.1020921397],
    threshold:[30.7584745971,32.5330932454,39.0253948478,55.2227560334],
    net:[-0.0700763156,-0.2340353156,-0.8338663156,-2.3303586156],
    market:[0.94,1.045,1.11,2.3525],other:[0,0,0.165,0.165],
    commit:[0,0.058959,0.42879,0.6827823]
  };
  result.periods.forEach((p,i)=>{
    for (const [key,values] of Object.entries(expected)) near(p[key],values[i]);
    near(p.note,2.3751);
    near(p.call,0.655);
    near(p.margin,0.5216247297);
    near(p.cash,1.64991489);
    near(p.available,4.4216484141);
    near(p.shortfall,-p.net);
  });
  near(result.bondPool,9.239111747);
  near(result.minRoll,53.72746359574472);
  near(result.maxNote,2.3050236844);
  near(result.replaceCall,0.25);
  near(result.replacePaper,0.5);
});

test('KIS first-day isolated shocks and joint shocks reproduce all 12 sensitivity cells',()=>{
  const cases = [
    [{call:0,roll:100,margin:0},[1.1226372394,2.0465484141,2.9704595888]],
    [{note:0,margin:0},[1.9027372394,2.8266484141,3.7505595888]],
    [{margin:0},[-0.4723627606,0.4515484141,1.3754595888]],
    [{},[-0.9939874903,-0.0700763156,0.8538348591]]
  ];
  for(const [overrides,values] of cases) {
    [20,30,40].forEach((liquid,i)=>near(simulate({...overrides,liquid}).periods[0].net,values[i]));
  }
});

test('KIS maturities and incremental drawdowns are counted once, not once per period',()=>{
  const full = simulate({note:0,roll:0,call:0,margin:0,bond:0,ksfc:0,commit:100});
  full.periods.forEach((p,i)=>{
    near(p.market,[1.88,2.09,2.22,4.705][i]);
    near(p.other,[0.2,0.2,0.53,0.53][i]);
    near(p.commit,[0,0.19653,1.4293,2.275941][i]);
    near(p.need,p.market+p.other+p.commit);
  });
  const covered = simulate({note:0,call:0,margin:0,commit:0,roll:100,bond:100,ksfc:100});
  for(const p of covered.periods) {
    assert.equal(p.need,0);
    assert.equal(p.threshold,0);
    assert.equal(p.shortfall,0);
    assert.equal(p.additional,0);
  }
});

test('KIS switching each resource independently closes the first-day gap',()=>{
  const {periods:[first],minRoll,maxNote} = simulate();
  for(const p of [{roll:minRoll},{liquid:first.threshold},{extra:first.shortfall},{note:100*maxNote/first.note}]) {
    near(simulate(p).periods[0].net,0);
  }
  const severe = simulate({cash:0,liquid:0,note:300,margin:100,call:100});
  assert.ok(severe.minRoll>100);
  assert.ok(severe.maxNote<0);
  assert.ok(severe.periods[0].threshold>100);
  const funded = simulate({extra:1000,cash:0});
  assert.equal(funded.minRoll,0);
  for(const p of funded.periods){
    near(p.additional,p.need);
    near(p.threshold,0);
    near(p.net,1000+2.7717335241-p.need);
  }
});

test('KIS capital loss and agency liquidity tests stay separate from KRW cash flows',()=>{
  const base = simulate();
  near(base.gap,10.0528);
  near(base.adjustedGap,3.3682);
  near(base.coverage,105.2307740091937);
  near(base.delayLimit,4.97076454910109);
  near(base.capitalLoss,1.44);
  near(base.capitalAfter,12.112201403982);
  for(const loss of [0,10,50,100]){
    const alt = simulate({loss});
    assert.deepEqual(alt.periods,base.periods);
    near(alt.capitalAfter,13.552201403982 - loss*0.048);
  }
});

test('KIS controls reject invalid numbers without silently replacing them by zero',()=>{
  for(const key of Object.keys(defaults)){
    const hi = key==='extra' ? 1000 : key==='note' ? 300 : 100;
    for(const value of [null,undefined,'',false,'50',NaN,Infinity,-1,hi+0.1]){
      assert.throws(()=>simulate({[key]:value}),RangeError);
    }
    for(const value of [0,hi/3,hi]) assert.doesNotThrow(()=>simulate({[key]:value}));
  }
  for(const args of [null,'',[],{unknown:1}]) assert.throws(()=>simulate(args),RangeError);
});

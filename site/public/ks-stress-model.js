// 2026-09-30 한국투자증권 별도, 금액은 조 원, 비율은 % 단위. extra만 조 원 입력.
export const defaults = Object.freeze({
  note:100, roll:50, call:25, ksfc:100, bond:50, margin:10,
  commit:30, cash:100, liquid:30, extra:0, loss:30
});

// DART III.7 잔여만기표와 주석 18의 기말 원화 원금 누계. 재차환은 추가하지 않는다.
// matched는 XI.2 확약 상대방과 기간을 대조한 74곳의 누적 만기액이다.
// 개별 종목의 확약 발동이 확인된 금액이 아니므로 별도의 이행률을 적용한다.
const schedule = [
  {day:1,  cp:0,     paper:1.88, bonds:0,    matched:0},
  {day:10, cp:0.21,  paper:1.88, bonds:0,    matched:0.196530},
  {day:30, cp:0.24,  paper:1.98, bonds:0.33, matched:1.429300},
  {day:90, cp:2.525, paper:2.18, bonds:0.33, matched:2.275941}
];
const bondPool = 4.405770450 + 4.833341297; // 주석 5(3) 국채·지방채와 특수채
const collateral = 1.068709403 + 4.147537894; // 주석 29 파생거래 주식·채권 담보가액
const peakNoteOutflow = 2.3751; // 당사 2026년 발행어음 하루 순감소 최대치
const limits = {note:300, extra:1000};

export function simulate(overrides = {}) {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new RangeError('가정 입력값을 확인하세요.');
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(defaults,key) || !Number.isFinite(value) || value < 0 || value > (limits[key] ?? 100)) {
      throw new RangeError('입력 범위 확인 · ' + key);
    }
  }
  const p = {...defaults,...overrides};
  // 순감소·콜 축소·추가 담보는 첫날 한 번만 발생하며 현금과 순재원도 한 번만 사용한다.
  const note = peakNoteOutflow * p.note / 100;
  const call = 2.62 * p.call / 100;
  const margin = collateral * p.margin / 100;
  const cash = 1.649914890 * p.cash / 100;
  const available = cash + p.extra + bondPool * p.liquid / 100;
  const periods = schedule.map(({day,cp,paper,bonds,matched}) => {
    const market = (cp + paper) * (1 - p.roll / 100);
    const other = bonds * (1 - p.bond / 100) + 0.2 * (1 - p.ksfc / 100);
    const commit = matched * p.commit / 100;
    const need = note + market + call + other + margin + commit;
    const additional = Math.max(0, need - cash);
    const threshold = 100 * Math.max(0, additional - p.extra) / bondPool;
    const net = available - need;
    return {day,note,market,call,other,margin,commit,need,cash,additional,threshold,net,
      available,shortfall:Math.max(0,-net)};
  });
  // 100% 초과 최소 차환율과 음수 순감소 여력도 의미가 있어 그대로 둔다.
  const minRoll = Math.max(0, p.roll - 100 * periods[0].net / schedule[0].paper);
  const maxNote = periods[0].net + note;

  // 한국신용평가 2026.12.18 7·10쪽과 별도 재무상태표. 누적 지급 수요와 합산하지 않는다.
  const assets = 67.7602, liabilities = 57.7074, contingent = 6.6846;
  const gap = assets - liabilities;
  const adjustedGap = gap - contingent;
  const capitalLoss = 4.8 * p.loss / 100;
  return {
    periods,minRoll,maxNote,bondPool,
    replaceCall:p.call / 100, replacePaper:1 - p.roll / 100, // 1조 원을 미리 1년물로 대체
    capitalLoss, capitalAfter:13.552201403982 - capitalLoss,
    gap,adjustedGap,delayLimit:100 * adjustedGap / assets,coverage:100 * assets / (liabilities + contingent)
  };
}

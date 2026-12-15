// Only explicitly attributed topics receive a byline. Keys match the saved checklist IDs.
const credits = new Map([
  ['venture-sourcing',  ['황승태', '2026-12-14']],
  ['rate-env-response',['황승태', '2026-12-14']],
  ['trading-funds',     ['이정규', '2026-12-14']],
  ['ima-maturity',      ['황승태', '2026-12-14']],
  ['capital-efficiency',['황승태', '2026-12-14']],
  ['asset-concentration',['황승태', '2026-12-14']]
]);

export function riskByline(topic) {
  const credit = credits.get(topic);
  if (!credit) return '';
  const [author, date] = credit;
  return `<small class="risk-byline"><span>작성자 <b>${author}</b></span><span>작성일 <time datetime="${date}">${date.replaceAll('-', '.')}</time></span></small>`;
}

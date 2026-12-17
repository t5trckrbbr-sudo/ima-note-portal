// Only attributed reports receive a byline. Keys match the saved checklist IDs.
const credits = new Map([
  ['venture-sourcing',  ['황승태', '2026-12-14']],
  ['rate-env-response',['황승태', '2026-12-14']],
  ['cash-buffer-analysis', ['황승태', '2026-12-16']],
  ['trading-funds',     ['이정규', '2026-12-14']]
]);

export function riskByline(topic) {
  if (topic==='risk-agenda') return '<small class="risk-byline"><span>작업일 <time datetime="2025-12-29">2025년 12월 29일</time></span><span>작성자 <b>황승태</b></span></small>';
  const credit = credits.get(topic);
  if (!credit) return '';
  const [author, date] = credit;
  return `<small class="risk-byline"><span>작성자 <b>${author}</b></span><span>작성일 <time datetime="${date}">${date.replaceAll('-', '.')}</time></span></small>`;
}

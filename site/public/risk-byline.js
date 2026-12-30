// Only attributed reports receive a byline. Keys match the saved checklist IDs.
const credits = new Map([
  ['risk-agenda',       ['황승태', '2025-12-29']],
  ['venture-sourcing',  ['황승태', '2026-12-14']],
  ['rate-env-response',['황승태', '2026-12-14']],
  ['cash-buffer-analysis', ['황승태', '2026-12-16']],
  ['dealer-risk',        ['ChatGPT', '2026-12-30']],
  ['note-alm',           ['ChatGPT', '2026-12-28']],
  ['trading-funds',     ['이정규', '2026-12-14']]
]);

export const reviewStatus = '<span class="cb-review-status">검토중</span>';

export function riskCreditFields(topic) {
  const credit = credits.get(topic);
  if (!credit) return '';
  const [author, date] = credit;
  return `<span>작성일 <time datetime="${date}">${date.replaceAll('-', '.')}</time></span><span>작업자 <b>${author}</b></span>`;
}

export function riskByline(topic) {
  const fields = riskCreditFields(topic);
  return fields ? `<small class="risk-byline">${fields}</small>` : '';
}

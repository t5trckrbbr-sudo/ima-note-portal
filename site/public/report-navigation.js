// Both reports live in #content, one at a time.
export function reportNavigation(stepTitles) {
  return `<div class="rr-topbar">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <a class="btn" href="#pension-risk">리스크점검 목록으로</a>
        <span class="badge amber">리스크점검 심층 대응 보고서</span>
      </div>
      <div class="chips" role="group" aria-label="보고서 보기 방식">
        <button type="button" class="chip active" data-rr-mode="linear">스토리라인 연속 보기</button>
        <button type="button" class="chip" data-rr-mode="slide">슬라이드 넘겨보기 (1장씩)</button>
      </div>
    </div>

    <nav class="rr-step-nav" aria-label="스토리라인 단계 이동">
      <div class="rr-pills">${stepTitles.map((label, idx) => `<button type="button" class="rr-step-pill ${idx === 0 ? 'active' : ''}" data-rr-step="${idx}">${label}</button>`).join('')}</div>
      <div class="rr-slide-pager" id="rr-slide-pager" hidden>
        <button type="button" class="btn" id="rr-prev">이전</button>
        <strong id="rr-slide-count">1 / ${stepTitles.length}</strong>
        <button type="button" class="btn primary" id="rr-next">다음</button>
      </div>
    </nav>`;
}

export function bindReportNavigation(root, overview = null) {
  const get = id => root.querySelector('#' + id);
  const panels = [...root.querySelectorAll('[data-rr-panel]')];
  const stepBtns = [...root.querySelectorAll('[data-rr-step]')];
  const modeBtns = [...root.querySelectorAll('[data-rr-mode]')];
  const nav = root.querySelector('.rr-step-nav');
  const header = document.querySelector('.topbar');
  let mode = 'linear';
  let activeIdx = 0;
  const measureHeader = () => {
    nav.style.setProperty('--rr-bar', ((header?.offsetHeight || 0) + 8) + 'px');
  };
  measureHeader();
  const highlight = idx => {
    activeIdx = idx;
    stepBtns.forEach((btn, i) => {
      btn.classList.toggle('active', i === idx);
      if (i === idx) btn.setAttribute('aria-current','step');
      else btn.removeAttribute('aria-current');
    });
    get('rr-slide-count').textContent = (idx + 1) + ' / ' + panels.length;
    const track = stepBtns[idx].parentElement;
    if (track.scrollWidth > track.clientWidth) {
      const btn = stepBtns[idx];
      track.scrollLeft = btn.offsetLeft - (track.clientWidth - btn.offsetWidth) / 2;
    }
  };
  const syncView = (idx, move = true) => {
    highlight(idx);
    modeBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.rrMode === mode);
      b.setAttribute('aria-pressed', String(b.dataset.rrMode === mode));
    });
    if (overview) overview.hidden = mode === 'slide' && idx !== 0;
    get('rr-slide-pager').hidden = mode !== 'slide';
    panels.forEach((p, i) => { p.hidden = mode === 'slide' && i !== idx; });
    if (move) {
      const target = idx === 0 && overview ? overview : panels[idx];
      const top = target.getBoundingClientRect().top + window.scrollY - inset();
      window.scrollTo({top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  };
  const inset = () => (header?.offsetHeight || 0) + 20 +
    (window.getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0);
  let frame = 0;
  const track = () => {
    if (frame || mode !== 'linear') return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (mode !== 'linear' || !root.isConnected) return;
      const line = inset() + 28;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const idx = atBottom ? panels.length - 1 : Math.max(0, panels.findLastIndex(p=>p.getBoundingClientRect().top <= line));
      if (idx !== activeIdx) highlight(idx);
    });
  };
  modeBtns.forEach(btn => btn.addEventListener('click', () => {
    if (mode === btn.dataset.rrMode) return;
    mode = btn.dataset.rrMode;
    syncView(activeIdx,activeIdx !== 0);
  }));
  stepBtns.forEach(btn => btn.addEventListener('click', () => syncView(Number(btn.dataset.rrStep))));
  get('rr-prev').addEventListener('click', () => syncView((activeIdx + panels.length - 1) % panels.length));
  get('rr-next').addEventListener('click', () => syncView((activeIdx + 1) % panels.length));
  window.addEventListener('scroll', track, {passive:true});
  window.addEventListener('resize', measureHeader);
  window.addEventListener('resize', track);
  syncView(0,false);
  const cleanup = () => {
    window.removeEventListener('scroll',track);
    window.removeEventListener('resize',measureHeader);
    window.removeEventListener('resize',track);
    if (frame) window.cancelAnimationFrame(frame);
  };
  return {syncView, inset, cleanup};
}

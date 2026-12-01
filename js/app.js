'use strict';

/* ---------- command palette ---------- */
function palette() {
  const cmds = [...NAV.filter(n => n[1]).map(n => ['Go to ' + n[1], () => go(n[0])]), ['New transaction', () => txModal()], ['Import CSV', () => A.txImport()], ['Reset everything', () => A.reset()], ['Switch language', () => A.lang()], ['Preview report', () => A.reportPreview()], ['Download report', () => A.report()], ['Toggle privacy mode', () => togg('privacy')], ['Toggle dark / light theme', () => A.theme()], ...Object.keys(RATE).map(c => ['Switch currency to ' + c, () => { S.set.cur = c; save(); render(); }]), ['Ask AI: analyze my spending', () => { go('advisor'); setTimeout(() => ask('Analyze my spending'), 50); }], ['Ask AI: 5-year forecast', () => { go('advisor'); setTimeout(() => ask('5-year forecast'), 50); }]];
  const o = openOverlay(); let sel = 0, list = cmds;
  o.innerHTML = `<div class="modal pal"><input id="pq" placeholder="Type a command…" autocomplete="off"><ul id="pl"></ul></div>`;
  const draw = () => { $('#pl').innerHTML = list.map((c, i) => `<li class="${i === sel ? 'on' : ''}" data-i="${i}">${c[0]}</li>`).join('') || '<li>No results</li>'; };
  const run = i => { const c = list[i]; if (c) { closeOverlay(); c[1](); } };
  $('#pq').oninput = e => { list = cmds.filter(c => (c[0] + ' ' + tt(c[0])).toLowerCase().includes(e.target.value.toLowerCase())); sel = 0; draw(); };
  o.onclick = e => { const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); else if (e.target === o) closeOverlay(); };
  modalKey = e => { if (e.key === 'Escape') closeOverlay(); else if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, list.length - 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); } else if (e.key === 'Enter') run(sel); };
  document.addEventListener('keydown', modalKey); draw(); $('#pq').focus();
}

/* ---------- shell ---------- */
function togg(k) { S.set[k] = !S.set[k]; save(); applySettings(); render(); }
function applySettings() { document.body.classList.toggle('light', S.set.theme === 'light' || S.set.theme === true); document.body.classList.toggle('privacy', !!S.set.privacy); document.body.classList.toggle('no-anim', !S.set.anim); $('#privacyToggle').classList.toggle('on', !!S.set.privacy); }
function sidebar() {
  $('#nav').innerHTML = NAV.map(n => n[1] ? `<button class="${view === n[0] ? 'on' : ''}" data-act="go" data-id="${n[0]}"${view === n[0] ? ' aria-current="page"' : ''}><span aria-hidden="true">${n[2]}</span>${n[1]}</button>` : `<h6>${n[0]}</h6>`).join('');
  const name = profileName();
  $('#sbAvatar').textContent = name.split(/\s+/).map(word => word[0]).join('').slice(0, 2).toUpperCase();
  $('#sbName').textContent = name;
  $$('#mobileNav [data-id]').forEach(button => {
    if (button.dataset.id === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}
function countUp(el) {
  const a = +el.dataset.from || 0, b = +el.dataset.n || 0; if (!animOK() || a === b) { el.textContent = b + '%'; return; }
  const t0 = performance.now(), D = 1300, f = t => { const p = Math.min(1, (t - t0) / D); el.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - p, 4))) + '%'; if (p < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function render() {
  Object.values(charts).forEach(c => c.destroy()); charts = {};
  const ent = enter && animOK(); enter = false; entering = ent;
  const v = $('#view'); v.innerHTML = `<div class="view-in${ent ? ' enter' : ''}">${V[view]()}</div>`; sidebar(); rollAll(v);
  const vi = v.firstElementChild;
  if (ent) { $$('.head,.wallet,.card', vi).forEach((e, i) => e.style.setProperty('--i', Math.min(i, 14))); $$('.tbl tbody tr', vi).forEach((r, i) => r.style.setProperty('--i', Math.min(i, 12))); setTimeout(() => vi.classList.remove('enter'), 2000); }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.bar>i[data-w]', v).forEach((i, k) => { if (ent) i.style.transitionDelay = Math.min(k, 10) * 60 + 200 + 'ms'; i.style.width = i.dataset.w + '%'; });
    $$('.ring[data-p]', v).forEach(r => { r.style.setProperty('--p', r.dataset.p); ringCache[r.dataset.k] = +r.dataset.p; });
    $$('.cnt', v).forEach(countUp);
  }));
  if (V[view].after) V[view].after();
  entering = false;
}
const cssv = n => getComputedStyle(document.body).getPropertyValue(n).trim() || 'rgba(255,255,255,.07)';
const mobileLayout = () => matchMedia('(max-width: 700px)').matches;
function setNav(open) {
  $('#sidebar').classList.toggle('open', open);
  $('#scrim').classList.toggle('open', open);
  document.body.classList.toggle('nav-open', open);
  $('.burger').setAttribute('aria-expanded', String(open));
  $('.mobile-more').setAttribute('aria-expanded', String(open));
  if (open && mobileLayout()) $('.mobile-drawer-close').focus();
}
function toggleNav() {
  const open = !$('#sidebar').classList.contains('open');
  setNav(open);
  if (!open && mobileLayout()) $('.mobile-more').focus();
}
function go(v) { view = v; enter = true; setNav(false); scrollTo({ top: 0, behavior: 'instant' }); render(); }
let lastPt = { x: innerWidth - 80, y: 30 };
addEventListener('pointerdown', e => { lastPt = { x: e.clientX, y: e.clientY }; }, true);
function swapTheme(fn) { /* circular reveal from the click point */
  if (!document.startViewTransition || !animOK()) return fn();
  const { x, y } = lastPt, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), t = document.startViewTransition(fn);
  t.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
}
document.addEventListener('pointermove', e => { const c = e.target.closest && e.target.closest('.card,.wallet'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); }, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sidebar').classList.contains('open')) toggleNav(); if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('hit')) { e.preventDefault(); e.target.click(); } });
let sw0 = null; /* swipe from the left edge opens the drawer, swipe left closes it */
document.addEventListener('touchstart', e => { const t = e.touches[0]; sw0 = { x: t.clientX, y: t.clientY }; }, { passive: true });
document.addEventListener('touchend', e => { if (!sw0 || innerWidth > 1024) return; const t = e.changedTouches[0], dx = t.clientX - sw0.x, dy = Math.abs(t.clientY - sw0.y), open = $('#sidebar').classList.contains('open'); if (Math.abs(dx) > 70 && dy < 50) { if (!open && sw0.x < 28 && dx > 0) setNav(true); else if (open && dx < 0) setNav(false); } sw0 = null; }, { passive: true });
function cashFlowDiagram() {
  const series = months(6).map(month => ({ month, income: monthSum(month, 'income'), expenses: monthSum(month, 'expense') }));
  const largest = Math.max(...series.flatMap(m => [m.income, m.expenses]));
  const title = tt('Income vs. expenses');
  if (!largest) return `<section class="detail-figure"><h3>${title}</h3><p class="lbl">${L('No transactions for these months.', 'За ці місяці транзакцій ще немає.')}</p></section>`;
  const groups = series.map(({ month, income, expenses }, index) => {
    const label = mLabel(month);
    const values = label + ' · ' + tt('Income') + ' ' + fmt(income, 2) + ' · ' + tt('Expenses') + ' ' + fmt(expenses, 2);
    return `<div class="detail-chart-group" role="listitem" style="--chart-delay:${index * 38}ms">
      <div class="detail-chart-bars sens" role="img" tabindex="0" title="${esc(values)}" aria-label="${esc(values)}">
        <i class="detail-in" aria-hidden="true" style="--h:${income / largest * 100}%"></i>
        <i class="detail-out" aria-hidden="true" style="--h:${expenses / largest * 100}%"></i>
      </div><span class="lbl">${esc(label)}</span>
    </div>`;
  }).join('');
  return `<figure class="detail-figure detail-flow">
    <figcaption>${title}</figcaption>
    <div class="detail-chart-legend"><span><i class="detail-in"></i>${tt('Income')}</span><span><i class="detail-out"></i>${tt('Expenses')}</span></div>
    <div class="detail-chart-grid" role="list">${groups}</div>
  </figure>`;
}

function spendingDiagram(rows, total) {
  let angle = 0;
  const slices = rows.map(({ cat, total: value }, i) => {
    const from = angle;
    angle = i === rows.length - 1 ? 100 : angle + value / total * 100;
    return `${CCOL[cat]} ${from}% ${angle}%`;
  });
  return `<figure class="detail-figure detail-spending">
    <figcaption>${L('Total expenses this month', 'Усі витрати за місяць')}</figcaption>
    <div class="detail-donut" style="--slices:${slices.join(',')}">
      <div class="detail-donut-center"><strong class="big sens">${fmt(total)}</strong></div>
    </div>
  </figure>`;
}

function detailModal(id) {
  const title = id === 'finance' ? L('Cash flow & bills', 'Рух коштів і платежі') : id === 'plans' ? L('Budgets & savings goals', 'Бюджети та цілі') : L('Spending breakdown', 'Структура витрат');
  let body = '';
  if (id === 'finance') {
    body = `${cashFlowDiagram()}<div class="detail-modal-grid"><div>${bills()}</div><div>${runwayCard()}</div></div>`;
  } else if (id === 'plans') {
    const budgets = S.budgets.map(b => { const spent = spentCat(b.cat), pc = b.limit ? spent / b.limit * 100 : 0, st = status(pc); return `<div class="detail-line"><div class="row" style="justify-content:space-between"><b>${esc(b.cat)}</b><span class="pill ${st[2]}">${st[1]}</span></div><div class="tn"><b class="sens">${fmt(spent)}</b> <span class="lbl">/ ${fmt(b.limit)} · ${Math.round(pc)}%</span></div><div class="bar ${st[0]}"><i data-w="${Math.min(pc,100)}"></i></div><div class="row"><button class="btn sm" data-act="editBud" data-id="${b.id}">${L('Edit', 'Змінити')}</button><button class="btn sm danger" data-act="delBud" data-id="${b.id}">${L('Delete', 'Видалити')}</button></div></div>`; }).join('');
    const goals = S.goals.map(g => { const pc = g.target ? Math.min(g.saved / g.target * 100, 100) : 0; return `<div class="detail-line"><div class="row" style="justify-content:space-between"><b>${esc(g.name)}</b><span class="lbl">${Math.round(pc)}%</span></div><div class="tn"><b class="sens">${fmt(g.saved)}</b> <span class="lbl">/ ${fmt(g.target)}</span></div><div class="bar"><i data-w="${pc}"></i></div><div class="row"><button class="btn sm primary" data-act="fund" data-id="${g.id}">${L('Add funds', 'Додати кошти')}</button><button class="btn sm" data-act="editGoal" data-id="${g.id}">${L('Edit', 'Змінити')}</button></div></div>`; }).join('');
    body = `<div class="detail-modal-grid"><section><div class="row" style="justify-content:space-between"><h3>${L('Monthly budgets', 'Місячні бюджети')}</h3><button class="btn sm primary" data-act="newBud">+ ${L('Budget', 'Бюджет')}</button></div>${budgets || `<div class="empty">${L('No budgets yet.', 'Бюджетів ще немає.')}</div>`}</section><section><div class="row" style="justify-content:space-between"><h3>${L('Savings goals', 'Цілі накопичень')}</h3><button class="btn sm primary" data-act="newGoal">+ ${L('Goal', 'Ціль')}</button></div>${goals || `<div class="empty">${L('No goals yet.', 'Цілей ще немає.')}</div>`}</section></div>`;
  } else {
    const rows = EXP.map(cat => ({ cat, total: spentCat(cat) })).filter(x => x.total > 0).sort((a,b) => b.total-a.total);
    const total = rows.reduce((a,x)=>a+x.total,0);
    body = `<div class="detail-spending-layout">${total ? spendingDiagram(rows, total) : ''}<div>${rows.map(x => `<div class="detail-line"><div class="row" style="justify-content:space-between"><span>${catBadge(x.cat)}</span><b class="sens tn">${fmt(x.total)}</b></div><div class="bar"><i data-w="${total ? x.total/total*100 : 0}"></i></div><div class="row" style="justify-content:space-between"><span class="lbl">${(x.total/total*100).toFixed(1)}% ${L('of monthly spending', 'від місячних витрат')}</span><button class="btn sm category-tx" type="button" data-act="txCategory" data-id="${esc(x.cat)}" aria-label="${esc(L('View transactions for ' + x.cat, 'Переглянути транзакції: ' + tt(x.cat)))}">${L('View transactions', 'Переглянути транзакції')}</button></div></div>`).join('') || `<div class="empty">${L('No expenses recorded this month.', 'Цього місяця витрат ще немає.')}</div>`}</div></div>`;
  }
  modal({ title, body, wide: true, ok: L('Done', 'Готово'), cancel: false, onOk: () => true });
  requestAnimationFrame(() => { $$('.bar>i[data-w]', $('#overlay')).forEach(el => el.style.width = el.dataset.w + '%'); if (id === 'finance') runwayInit(); });
}

const A = {
  detail: id => detailModal(id),
  pmenu: () => { const b = $('#profileBox'), o = b.classList.toggle('open'); $('.me', b).setAttribute('aria-expanded', o); },
  go: id => { $('#profileBox').classList.remove('open'); go(id); }, menu: toggleNav, palette, privacy: () => togg('privacy'), theme: () => swapTheme(() => { S.set.theme = S.set.theme === 'light' ? 'dark' : 'light'; save(); applySettings(); render(); }),
  newTx: () => { setNav(false); txModal(); }, editTx: id => txModal(id), delTx: id => confirmBox('Delete transaction?', 'This cannot be undone.', 'Delete', () => { S.tx = S.tx.filter(t => t.id !== id); save(); render(); toast('Transaction deleted'); }),
  acctFilter: id => { F.acct = F.acct === id ? '' : id; if (view === 'dashboard') { go('transactions'); } },
  nwr: id => { S.nwr = id; save(); if (view === 'dashboard' && charts.c2 && charts.c2.$swap) { $$('[data-act="nwr"]').forEach(b => { const active = b.dataset.id === id; b.classList.toggle('viol', active); b.setAttribute('aria-pressed', String(active)); }); charts.c2.$swap(id); } else render(); }, cat: id => catModal(id), tf: id => { S.tf = +id; save(); render(); }, newBud: () => budModal(), editBud: id => budModal(id), delBud: id => confirmBox('Delete budget?', 'The category stays, only its limit is removed.', 'Delete', () => { S.budgets = S.budgets.filter(b => b.id !== id); save(); render(); }),
  newGoal: () => goalModal(), editGoal: id => goalModal(id), fund: id => fundModal(id), delGoal: id => confirmBox('Delete goal?', 'Saved progress for this goal will be removed.', 'Delete', () => { S.goals = S.goals.filter(g => g.id !== id); save(); render(); }),
  ask: id => ask(id), askBox: () => { const i = $('#aq'); ask(i.value); i.value = ''; }, sw: id => { if (id === 'theme') { A.theme(); } else togg(id); },
  csv: () => exportTransactions(S.tx, 'moneymind-transactions.csv'),
  txCsv: () => { const rows = filtered(); if (rows.length) exportTransactions(rows, 'moneymind-filtered-transactions.csv'); },
  txReset: () => { F = defaultTxFilters(); V.transactions.after(); $('#fq').focus(); },
  txPreset: type => {
    const active = F.type === type && F.range === 'month';
    F.type = active ? '' : type;
    F.range = active ? '' : 'month';
    V.transactions.after();
  },
  txCategory: cat => {
    closeOverlay();
    F = { ...defaultTxFilters(), type: 'expense', cat, range: 'month' };
    go('transactions');
  },
  txImport: importTransactionsModal,
  csvTemplate: () => download('moneymind-import-template.csv', TX_CSV_COLUMNS.join(',') + '\r\n', 'text/csv;charset=utf-8'),
  json: () => download('moneymind-backup.json', JSON.stringify(S, null, 2), 'application/json'),
  restore: () => confirmBox('Restore demo data?', 'This replaces your current data with realistic demo data. Your name and email are kept.', 'Restore', () => { const p = S.profile, language = lang(); S = demo(); S.lang = language; S.profile = p; save(); applySettings(); render(); toast('Demo data restored'); }),
  lang: () => setLang(lang() === 'uk' ? 'en' : 'uk'),
  reset: () => confirmBox('Reset everything?', 'This wipes all data, profile and settings and starts again from zero with the welcome screen. Export a backup first if you need one.', 'Reset everything', () => {
    try { localStorage.removeItem('mm3b'); } catch (e) { } mem = null; S = blank(); rollCache = {}; ringCache = {}; enter = true; F = defaultTxFilters(); view = 'dashboard';
    applySettings(); scrollTo({ top: 0, behavior: 'instant' }); render(); setTimeout(onboard, 30);
  }),
  newBill: () => billModal(), delBill: id => { S.recur = S.recur.filter(r => r.id !== id); save(); render(); },
  reportPreview: previewReport,
  reportCopy: copyReport,
  report: () => downloadReport(),
  clear: () => confirmBox('Clear all data?', 'All transactions, budgets and goals will be permanently removed. Export a backup first if you need one.', 'Clear everything', () => { Object.assign(S, { tx: [], budgets: [], goals: [] }); save(); render(); toast('All data cleared'); })
};
document.addEventListener('click', e => { if (!e.target.closest('#profileBox')) $('#profileBox').classList.remove('open'); const t = e.target.closest('[data-act]'); if (t && A[t.dataset.act]) A[t.dataset.act](t.dataset.id); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.onboarded) { e.preventDefault(); $('#overlay').hidden ? palette() : closeOverlay(); } if (e.key === 'Enter' && e.target.id === 'aq') A.askBox(); });

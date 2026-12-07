'use strict';

/* ---------- views ---------- */
const V = {};
function head(t, p, extra = '') { return `<div class="head"><div><h1>${t}</h1><p>${p}</p></div><div class="row">${extra}</div></div>`; }
function mkChart(id, cfg) {
  const c = $('#' + id);
  if (!c || typeof Chart === 'undefined') return;
  if (charts[id]) charts[id].destroy();
  Chart.defaults.color = getComputedStyle(document.body).getPropertyValue('--tx2').trim(); Chart.defaults.font.family = "'DM Sans', system-ui, sans-serif";
  const g = getComputedStyle(document.body).getPropertyValue('--grid').trim();
  cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: animOK() ? { duration: 1500, easing: 'easeOutQuint', delay: c => c.type === 'data' && c.mode === 'default' ? c.dataIndex * 70 + c.datasetIndex * 140 : 0 } : false }, cfg.options);
  if (cfg.type !== 'doughnut') { cfg.options.scales = cfg.options.scales || { x: { grid: { display: false } }, y: { grid: { color: g }, ticks: { callback: v => fmt(v) } } }; }
  cfg.options.plugins = Object.assign({ legend: { labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, pointStyle: 'circle' } }, tooltip: { callbacks: { label: c => ` ${c.dataset.label || c.label}: ${fmt(c.parsed.y !== undefined ? c.parsed.y : c.parsed)}` } } }, cfg.options.plugins);
  charts[id] = new Chart(c, cfg);
}
let justAdded = null;
const flagNew = id => { justAdded = id; setTimeout(() => { if (justAdded === id) justAdded = null; }, 2600); };
const txRow = t => `<tr${t.id === justAdded ? ` class="tx-new ${t.type}"` : ''}><td><time>${t.date}</time></td><td>${esc(t.note)}</td><td>${catBadge(t.cat)}</td><td><span class="badge info">${acctName(t.acct)}</span></td><td class="r tn ${t.type === 'income' ? 't-in' : 't-out'}"><span class="sens">${fmt(t.type === 'income' ? t.amt : -t.amt, 2, true)}</span></td></tr>`;


/* Phantom-style chart plugin: glow line, crosshair, halo dot */
const phantom = {
  id: 'phantom',
  beforeDatasetsDraw(c) {
    c.$t0 = c.$t0 || performance.now(); const br = animOK() ? (Math.sin(performance.now() / 700) + 1) / 2 : 0;
    c.ctx.save();
  },
  afterDatasetsDraw(c) {
    c.ctx.restore(); const { ctx, chartArea: ar } = c, col = c.data.datasets[0].borderColor, a = c.getActiveElements();
    if (a.length) {
      const el = a[0].element; if (!isFinite(el.x)) return;
      ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(el.x, ar.top); ctx.lineTo(el.x, ar.bottom); ctx.stroke();
      ctx.fillStyle = col + '33'; ctx.beginPath(); ctx.arc(el.x, el.y, 11, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.strokeStyle = '#06070b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(el.x, el.y, 5, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (animOK() && performance.now() - c.$t0 > (c.data.datasets[0].introMs || 1100)) {
      const pts = c.getDatasetMeta(0).data, el = pts[pts.length - 1]; if (!el || !isFinite(el.x)) return;
      const ph = (Math.sin(performance.now() / 380) + 1) / 2;
      ctx.save(); ctx.globalAlpha = .45 * (1 - ph); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(el.x, el.y, 5 + ph * 13, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = col; ctx.strokeStyle = '#06070b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(el.x, el.y, 5, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  },
  afterDraw(c) {
    if (c.$loop || !animOK()) return; c.$loop = true;
    const tick = () => { if (!c.ctx || !c.canvas || !c.canvas.isConnected) return; c.draw(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }
};
/* progressive left-to-right line draw-in */
function drawIn(n, total = 1900) {
  if (!animOK()) return false; const dl = total / n;
  const prevY = x => x.index === 0 ? x.chart.scales.y.getPixelForValue(x.chart.scales.y.min) : x.chart.getDatasetMeta(x.datasetIndex).data[x.index - 1].getProps(['y'], true).y;
  return { x: { type: 'number', easing: 'linear', duration: dl, from: NaN, delay(x) { if (x.type !== 'data' || x.xStarted) return 0; x.xStarted = true; return x.index * dl; } }, y: { type: 'number', easing: 'linear', duration: dl, from: prevY, delay(x) { if (x.type !== 'data' || x.yStarted) return 0; x.yStarted = true; return x.index * dl; } } };
}
function nwSeries(range) {
  const first = S.tx.reduce((m, t) => t.date < m ? t.date : m, ymd(now)), days = range === 'all' ? Math.min(730, Math.max(30, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(first + 'T00:00')) / 864e5) + 2)) : +range, today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), back = [];
  /* cash accounts move only with transactions; the Investment Vault follows the compound-interest formula for each day */
  const byDay = {}; S.tx.forEach(t => { if (t.acct !== 'inv') byDay[t.date] = (byDay[t.date] || 0) + (t.type === 'income' ? t.amt : -t.amt); });
  let cash = netWorth() - bal('inv');
  for (let i = 0; i < days; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i); const k = ymd(d);
    const at = i === 0 ? Date.now() : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).getTime();
    back.push({ d, v: cash + invValue(at) }); cash -= byDay[k] || 0;
  }
  back.reverse();
  return back;
}

V.dashboard = () => {
  const p = S.profile, h = now.getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const pm = mk(addM(-1)), inc = monthSum(CUR_M, 'income'), exp = monthSum(CUR_M, 'expense'), pi = monthSum(pm, 'income'), pe = monthSum(pm, 'expense');
  const nwPrev = netWorth() - (inc - exp), kpi = (l, k, v, tr, inv) => `<div class="card"><span class="lbl">${l}</span><span class="big">${roll(k, v, k === 'k_nw' ? 4 : 0)}</span>${inv ? pill(-tr) : pill(tr)} <span class="lbl">vs last month</span></div>`;
  const recent = [...S.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const bud = S.budgets.slice(0, 4).map(b => { const sp = spentCat(b.cat), pc = sp / b.limit * 100, st = status(pc); return `<div class="item hit" data-act="cat" data-id="${b.cat}" tabindex="0" role="button"><div class="row"><span>${b.cat}</span><span class="lbl tn"><span class="sens">${fmt(sp)}</span> / <span class="sens">${fmt(b.limit)}</span></span></div><div class="bar ${st[0]}"><i data-w="${Math.min(pc, 100)}"></i></div></div>`; }).join('');
  const goals = S.goals.map(x => `<div class="item"><div class="row"><span>${esc(x.name)}</span><span class="lbl tn">${Math.round(x.saved / x.target * 100)}%</span></div><div class="bar"><i data-w="${Math.min(x.saved / x.target * 100, 100)}"></i></div></div>`).join('');
  return `${head(`${g}, ${esc(firstName())}`, 'Here is where your money stands today.', `<button class="btn" data-act="palette">${tt('Commands')}</button><button class="btn" data-act="privacy">Privacy mode</button>`)}
<div class="grid g4">${kpi('Total net worth', 'k_nw', netWorth(), trend(netWorth(), nwPrev))}${kpi('Monthly income', 'k_in', inc, trend(inc, pi))}${kpi('Monthly expenses', 'k_ex', exp, trend(exp, pe), 1)}${kpi('Net savings', 'k_sv', inc - exp, trend(inc - exp, pi - pe))}</div>
${wallets()}
<div class="grid g2"><div class="card"><h3>Income vs. expenses</h3><div class="chart"><canvas id="c1"></canvas></div></div><div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="lbl" id="nwLbl">Net worth</span><span class="big num sens" id="nwVal" style="margin:2px 0 4px"></span><span id="nwChg"></span></div><div class="chips">${['30', '90', 'all'].map(r => `<button class="chip ${(S.nwr || '90') === r ? 'viol' : ''}" data-act="nwr" data-id="${r}" aria-pressed="${(S.nwr || '90') === r}">${r === 'all' ? 'ALL' : r === '30' ? '1M' : '3M'}</button>`).join('')}</div></div><div class="chart" style="height:230px"><canvas id="c2"></canvas></div></div></div>
<div class="grid">${runwayCard()}</div>
<div class="grid g3"><div class="card"><h3>Spending by category</h3><div class="chart"><canvas id="c3"></canvas></div></div><div class="card"><h3>Monthly budgets</h3>${bud || '<div class="empty">No budgets yet.</div>'}</div><div class="card"><h3>Savings goals</h3>${goals || '<div class="empty">No goals yet.</div>'}</div></div>
<div class="grid g2" style="grid-template-columns:2fr 1fr"><div class="card"><h3>Recent transactions</h3><div class="scroll-x"><table class="tbl"><tbody>${recent.map(txRow).join('') || '<tr><td class="empty">No transactions yet. Add your first one with + New transaction.</td></tr>'}</tbody></table></div></div>${bills()}</div>`;
};
const wallets = () => `<div class="wallets">${ACCTS.map((a, i) => `<button class="wallet w${i} ${F.acct === a.id ? 'on' : ''}" data-act="acctFilter" data-id="${a.id}"><span class="lbl">${a.name}</span><b>${roll('w_' + a.id, bal(a.id), a.id === 'inv' ? 4 : 0)}</b>${a.id === 'inv' ? `<span class="lbl accr" id="accr">${accrText()}</span>` : ''}<span class="lbl">${S.tx.filter(t => t.acct === a.id).length} transactions · tap to filter</span></button>`).join('')}</div>`;
function bills() {
  const td = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const rows = recur().map(r => { let d = new Date(now.getFullYear(), now.getMonth(), r.d); if (d < td) d = new Date(now.getFullYear(), now.getMonth() + 1, r.d); return { ...r, due: Math.round((d - td) / 864e5) }; }).sort((a, b) => a.due - b.due);
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3>Upcoming bills</h3><button class="btn sm" data-act="newBill">+ Add bill</button></div><p class="lbl">Fixed monthly burn <b class="sens num">${fmt(sum(recur().map(r => ({ amt: r.a }))), 2)}</b></p><br>${rows.map(r => `<div class="row item" style="justify-content:space-between"><span>${esc(r.n)}<br><small class="lbl sens">${fmt(r.a, 2)}</small></span><span class="row"><span class="pill ${r.due <= 3 ? 'warn' : 'info'}">${r.due === 0 ? 'Due today' : r.due === 1 ? 'Due in 1 day' : 'Due in ' + r.due + ' days'}</span><button class="btn sm danger" data-act="delBill" data-id="${r.id}" aria-label="Remove bill">✕</button></span></div>`).join('') || '<div class="empty">No recurring bills yet. Add rent, internet or subscriptions to track them.</div>'}</div>`;
}
V.dashboard.after = () => {
  const ms = months(6);
  mkChart('c1', { type: 'bar', data: { labels: ms.map(mLabel), datasets: [{ label: tt('Income'), data: ms.map(m => monthSum(m, 'income')), backgroundColor: '#00e676', borderRadius: 6 }, { label: tt('Expenses'), data: ms.map(m => monthSum(m, 'expense')), backgroundColor: '#ff2e55', borderRadius: 6 }] } });
  const nw = { ser: [], vals: [] }, load = r => { nw.ser = nwSeries(r); nw.vals = nw.ser.map(p => p.v); }, nwCol = () => nw.vals[nw.vals.length - 1] >= nw.vals[0] ? '#00e676' : '#ff2e55';
  const nwGrad = () => 'rgba(0,0,0,0)';
  const show = (i, fast, pop) => {
    const { ser, vals } = nw, v = vals[i], d = ser[i].d, first = vals[0], nv = $('#nwVal');
    if (i === vals.length - 1) { const str = fmt(v, mobileLayout() ? 2 : 4), pv = rollCache.nwVal; if (nv.dataset.rollingValue === undefined) nv.dataset.rollingValue = pv !== undefined && pv !== str ? pv : (pv === str ? '' : str.replace(/\d/g, '0')); setRollingNumber(nv, str, fast); rollCache.nwVal = str; } else setRollingNumber(nv, fmt(v, 2), true);
    $('#nwLbl').textContent = i === vals.length - 1 ? 'Net worth' : d.toLocaleDateString(LOC(), { month: 'short', day: 'numeric', year: 'numeric' });
    const ch = v - first, pc = first ? ch / first * 100 : 0; $('#nwChg').innerHTML = `<span class="pill ${ch >= 0 ? 'up' : 'down'}${pop && animOK() ? ' pop' : ''}">${ch >= 0 ? '+' : '-'}${fmt(Math.abs(ch))} (${Math.abs(pc).toFixed(2)}%)</span>`;
  };
  load(S.nwr || '90'); const col0 = nwCol();
  mkChart('c2', { type: 'line', plugins: [phantom], data: { labels: nw.ser.map(p => ymd(p.d)), datasets: [{ data: nw.vals, borderColor: col0, backgroundColor: nwGrad(), fill: false, tension: .4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 0, introMs: 2000 }] },
    options: { animation: drawIn(nw.vals.length), layout: { padding: { top: 10, right: 18 } }, interaction: { mode: 'index', intersect: false }, scales: { x: { display: false }, y: { display: false, grace: '12%' } }, plugins: { legend: { display: false }, tooltip: { enabled: false } }, onHover: (e, a) => { if (a.length) show(a[0].index, true); }, events: ['mousemove', 'mouseout', 'touchstart', 'touchmove'] } });
  show(nw.vals.length - 1);
  if (charts.c2) {
    charts.c2.$show = show;
    $('#c2').onmouseleave = $('#c2').ontouchend = () => show(nw.vals.length - 1, true);
    /* 1M / 3M / ALL: update the existing chart when changing the range. */
    charts.c2.$swap = r => { const c = charts.c2, ds = c.data.datasets[0]; load(r); const col = nwCol(); c.data.labels = nw.ser.map(p => ymd(p.d)); ds.data = nw.vals; ds.borderColor = col; ds.backgroundColor = nwGrad(); ds.introMs = 1100; c.$t0 = performance.now(); c.options.animation = animOK() ? { duration: 850, easing: 'easeInOutCubic' } : false; c.update(); show(nw.vals.length - 1, false, true); };
  }
  runwayInit();
  let cats = EXP.map(c => [c, spentCat(c)]).filter(x => x[1] > 0); if (!cats.length) cats = [['No spending yet', 1]];
  mkChart('c3', { type: 'doughnut', data: { labels: cats.map(x => tt(x[0])), datasets: [{ data: cats.map(x => x[1]), backgroundColor: cats.map(x => CCOL[x[0]] || '#2a2f45'), borderWidth: 0 }] }, options: { cutout: '68%', onClick: (e, a) => { if (a.length && cats[a[0].index][0] !== 'No spending yet') catModal(cats[a[0].index][0]); }, onHover: (e, a) => { e.native.target.style.cursor = a.length ? 'pointer' : 'default'; }, plugins: { legend: { position: 'bottom', labels: { boxWidth: 8, usePointStyle: true } } } } });
};

V.transactions = () => `${head('Transactions', 'Search, filter and manage every movement of money.', '<button class="btn" type="button" data-act="txImport">Import CSV</button>')}
<section class="tx-tools" aria-label="Transaction filters">
<div class="filters"><input class="fld tx-search" id="fq" type="search" autocomplete="off" placeholder="Search notes or categories" aria-label="Search notes or categories" value="${esc(F.q)}">
<select class="fld" id="ft" aria-label="Transaction type"><option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
<select class="fld" id="fc" aria-label="Category"><option value="">All categories</option>${opts([...INC, ...EXP], F.cat)}</select>
<select class="fld" id="fa" aria-label="Account"><option value="">All accounts</option>${ACCTS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select>
<select class="fld" id="fr" aria-label="Transaction date"><option value="">Any date</option><option value="month">This month</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>
<select class="fld" id="fs" aria-label="Transaction sorting"><option value="new">Newest</option><option value="old">Oldest</option><option value="hi">Highest amount</option><option value="lo">Lowest amount</option></select></div>
<div class="row tx-presets" role="group" aria-label="${L('Quick transaction filters', 'Швидкі фільтри транзакцій')}">
  <button type="button" class="chip" id="txMonthExpense" data-act="txPreset" data-id="expense" aria-pressed="false">${L('Expenses this month', 'Витрати за місяць')}</button>
  <button type="button" class="chip" id="txMonthIncome" data-act="txPreset" data-id="income" aria-pressed="false">${L('Income this month', 'Доходи за місяць')}</button>
</div>
<div class="card tx-toolbar">
  <div class="tx-summary" id="txSum" aria-live="polite"></div>
  <div class="tx-actions">
    <button class="btn sm" id="txReset" type="button" data-act="txReset">Clear filters</button>
    <button class="btn sm" id="txCsv" type="button" data-act="txCsv">Export results</button>
  </div>
</div>
</section>
<div class="card tx-list"><div class="scroll-x" id="txList" role="region" aria-label="Transaction list" tabindex="0"></div></div>`;
V.transactions.after = () => {
  [['ft', 'type'], ['fc', 'cat'], ['fa', 'acct'], ['fr', 'range'], ['fs', 'sort']].forEach(([id, k]) => { const e = $('#' + id); e.value = F[k]; e.onchange = () => { F[k] = e.value; txList(); }; });
  const search = $('#fq');
  search.value = F.q;
  search.oninput = e => { F.q = e.target.value; txList(); };
  txList();
};

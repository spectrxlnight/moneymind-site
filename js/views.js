'use strict';

const fcS = () => ({ c: S.fc ? S.fc[0] : 1200, r: S.fc ? S.fc[1] : +(invRate() * 100).toFixed(1), y: S.fc && S.fc[2] || 5 });
const fcCalc = (st = fcS()) => { const P = bal('inv'), end = fv(P, st.c, st.r / 100, st.y), put = P + st.c * 12 * st.y; return { P, end, put, gain: end - put }; };
const yrs = y => L(y === 1 ? 'year' : 'years', y % 10 === 1 && y % 100 !== 11 ? 'рік' : [2, 3, 4].includes(y % 10) && ![12, 13, 14].includes(y % 100) ? 'роки' : 'років');
function setRoll(k, v, d = 0, fast = false) { const el = $(`.roll[data-k="${k}"]`); if (!el) return; const str = fmt(v, d); el.dataset.v = str; setRollingNumber(el, str, fast); rollCache[k] = str; }
V.analytics = () => {
  const tf = S.tf ?? 3, ms = tf === 0 ? [...new Set(S.tx.map(t => t.date.slice(0, 7)))].sort() : months(tf), l = S.tx.filter(t => ms.includes(t.date.slice(0, 7)));
  const ex = l.filter(t => t.type === 'expense'), inc = sum(l.filter(t => t.type === 'income')), out = sum(ex), cats = EXP.map(c => [c, sum(ex.filter(t => t.cat === c))]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const k = (l, v) => `<div class="card"><span class="lbl">${l}</span><span class="big">${v}</span></div>`;
  return `${head('Analytics', 'Understand where money goes and where it could grow.', `<div class="chips">${[[1, 'This month'], [3, 'Last 3 months'], [6, 'Last 6 months'], [0, 'All time']].map(([v, n]) => `<button class="chip ${tf === v ? 'viol' : ''}" data-act="tf" data-id="${v}">${n}</button>`).join('')}</div>`)}
<div class="grid g4">${k('Average expense', roll('a1', ex.length ? out / ex.length : 0, 2))}${k('Net cash flow', roll('a2', inc - out, 0, true))}${k('Transaction volume', `<span class="num">${l.length}</span>`)}${k('Savings efficiency', `<span class="num">${pct(inc ? (inc - out) / inc * 100 : 0)}</span>`)}</div>
<div class="grid g2"><div class="card"><h3>Monthly comparison</h3><div class="chart"><canvas id="a1"></canvas></div></div><div class="card"><h3>Spending velocity</h3><div class="chart"><canvas id="a2"></canvas></div></div></div>
<div class="grid g2" style="grid-template-columns:3fr 2fr"><div class="card"><h3>${L('Investment forecaster', 'Прогноз інвестицій')}</h3><div class="grid g2" style="margin-bottom:6px"><label class="lbl">${L('Monthly contribution', 'Щомісячний внесок')}: <b class="num" id="sv1"></b><input type="range" id="r1" min="0" max="5000" step="50" value="${fcS().c}"></label><label class="lbl">${L('Annual return', 'Річна дохідність')}: <b class="num" id="sv2"></b><input type="range" id="r2" min="0" max="20" step=".5" value="${fcS().r}"></label></div><label class="lbl" style="display:block;margin-bottom:14px">${L('Horizon', 'Горизонт')}: <b class="num" id="sv3"></b><input type="range" id="r3" min="1" max="40" step="1" value="${fcS().y}"></label>
<div class="fcstats"><div><span class="lbl">${L('Portfolio value', 'Вартість портфеля')}</span><b class="num big" style="color:var(--em)">${roll('f_fv', fcCalc().end)}</b></div><div><span class="lbl">${L('Contributed', 'Внесено')}</span><b class="num big">${roll('f_c', fcCalc().put)}</b></div><div><span class="lbl">${L('Interest earned', 'Зароблено відсотків')}</span><b class="num big" style="color:var(--violet)">${roll('f_g', fcCalc().gain)}</b></div></div>
<p class="lbl formula">FV = P·(1+i)<sup>n</sup> + C·((1+i)<sup>n</sup> − 1) / i <span id="fcF"></span></p><div class="chart"><canvas id="a3"></canvas></div></div>
<div class="card"><h3>Category ranking</h3>${cats.map(([c, v]) => `<div class="item"><div class="row"><span>${catBadge(c)}</span><span class="lbl tn"><span class="sens">${fmt(v)}</span> · ${pct(v / out * 100)}</span></div><div class="bar"><i data-w="${v / out * 100}"></i></div></div>`).join('') || '<div class="empty">No spending in this range.</div>'}</div></div>`;
};
V.analytics.after = () => {
  const tf = S.tf ?? 3, ms = tf === 0 ? [...new Set(S.tx.map(t => t.date.slice(0, 7)))].sort() : months(tf);
  mkChart('a1', { type: 'bar', data: { labels: ms.map(mLabel), datasets: [{ label: tt('Income'), data: ms.map(m => monthSum(m, 'income')), backgroundColor: '#00e676', borderRadius: 6 }, { label: tt('Expenses'), data: ms.map(m => monthSum(m, 'expense')), backgroundColor: '#ff2e55', borderRadius: 6 }] } });
  const cum = m => { let a = 0; return Array.from({ length: 31 }, (_, d) => (a += sum(inM(m).filter(t => t.type === 'expense' && +t.date.slice(8) === d + 1)))); };
  const pm = mk(addM(-1)), cur = cum(CUR_M).slice(0, now.getDate());
  mkChart('a2', { type: 'line', data: { labels: Array.from({ length: 31 }, (_, i) => i + 1), datasets: [{ label: tt('This month'), data: cur, borderColor: '#ff2e55', borderWidth: 2.5, tension: .3, pointRadius: 0 }, { label: tt('Last month'), data: cum(pm), borderColor: '#6b7190', borderDash: [5, 5], tension: .3, pointRadius: 0 }] } });
  const upd = () => {
    const st = { c: +$('#r1').value, r: +$('#r2').value, y: +$('#r3').value }; S.fc = [st.c, st.r, st.y]; save();
    $('#sv1').textContent = fmt(st.c); $('#sv2').textContent = st.r + '%'; $('#sv3').textContent = st.y + ' ' + yrs(st.y);
    const k = fcCalc(st); setRoll('f_fv', k.end); setRoll('f_c', k.put); setRoll('f_g', k.gain);
    const i = Math.pow(1 + st.r / 100, 1 / 12) - 1; $('#fcF').textContent = `· i = (1+${st.r}%)^(1/12) − 1 = ${(i * 100).toFixed(4)}% · n = ${st.y * 12}`;
    const pts = [], put = []; for (let y = 0; y <= st.y; y++) { pts.push(fv(k.P, st.c, st.r / 100, y)); put.push(k.P + st.c * 12 * y); }
    const labels = pts.map((_, y) => y ? tt('Year') + ' ' + y : tt('Today')), ch = charts.a3;
    if (ch) { ch.data.labels = labels; ch.data.datasets[0].data = pts; ch.data.datasets[1].data = put; ch.options.animation = animOK() ? { duration: 650, easing: 'easeOutCubic' } : false; ch.update(); return; }
    mkChart('a3', { type: 'line', data: { labels, datasets: [{ label: tt('Projected wealth'), data: pts, borderColor: '#00e676', backgroundColor: 'transparent', fill: false, tension: .35, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 0, introMs: 1100 }, { label: L('Contributions', 'Внески'), data: put, borderColor: '#6b7190', borderDash: [5, 5], tension: .35, borderWidth: 2, pointRadius: 0, pointHoverRadius: 0 }] }, options: { interaction: { mode: 'index', intersect: false } } });
  }; ['#r1', '#r2', '#r3'].forEach(id => $(id).oninput = upd); upd();
};


/* ---------- category drill-down ---------- */
function catBody(cat, per) {
  const keys = per === 'm' ? [CUR_M] : per === '3' ? months(3) : null, inP = t => !keys || keys.includes(t.date.slice(0, 7));
  const list = S.tx.filter(t => t.type === 'expense' && t.cat === cat && inP(t)).sort((a, b) => b.date.localeCompare(a.date));
  const total = sum(list), n = list.length, all = sum(S.tx.filter(t => t.type === 'expense' && inP(t))), big = list.reduce((m, t) => t.amt > m ? t.amt : m, 0);
  const b = S.budgets.find(x => x.cat === cat), bp = b ? spentCat(cat) / b.limit * 100 : 0, st = status(bp);
  const ms = months(6), vals = ms.map(m => spentCat(cat, m)), mx = Math.max(...vals, 1);
  const stat = (l, v) => `<div><span class="lbl">${l}</span><b class="num sens">${v}</b></div>`;
  return `${b ? `<div class="item" style="margin:16px 0 4px"><div class="row"><span class="lbl">${L('Monthly budget', 'Місячний бюджет')}</span><span class="pill ${st[2]}">${tt(st[1])}, ${Math.round(bp)}%</span></div><div class="bar ${st[0]}"><i data-w="${Math.min(bp, 100)}"></i></div></div>` : ''}
<div class="cat-sum">${stat(L('Spent', 'Витрачено'), fmt(total, 2))}${stat(L('Transactions', 'Транзакцій'), n)}${stat(L('Average', 'Середня'), fmt(n ? total / n : 0, 2))}${stat(L('Largest', 'Найбільша'), fmt(big, 2))}${stat(L('Share of spending', 'Частка витрат'), (all ? total / all * 100 : 0).toFixed(1) + '%')}</div>
<div class="mini-wrap"><span class="lbl">${L('Last 6 months', 'Останні 6 місяців')}</span><div class="mini">${vals.map((v, i) => `<div title="${fmt(v)}"><i data-h="${Math.max(v / mx * 100, 3)}"></i><small class="lbl">${mLabel(ms[i])}</small></div>`).join('')}</div></div>
<div class="catlist">${list.map((t, i) => `<div class="cat-row" style="--i:${Math.min(i, 12)}"><time class="lbl">${t.date}</time><span>${esc(t.note)}<br><small class="lbl">${acctName(t.acct)}</small></span><b class="num t-out sens">${fmt(-t.amt, 2, true)}</b></div>`).join('') || `<div class="empty">${L('No transactions in this period.', 'У цьому періоді транзакцій немає.')}</div>`}</div>`;
}
function catAnim() { requestAnimationFrame(() => requestAnimationFrame(() => { $$('#catBody .mini i').forEach((i, k) => { i.style.transitionDelay = k * 50 + 'ms'; i.style.height = i.dataset.h + '%'; }); $$('#catBody .bar>i').forEach(i => i.style.width = i.dataset.w + '%'); })); }
function catModal(cat, per = 'm') {
  modal({
    title: `<span class="dot" style="background:${CCOL[cat] || '#ef4444'}"></span>${tt(cat)}`, wide: true, cancel: L('Close', 'Закрити'), ok: L('Add expense', 'Додати витрату'),
    body: `<div class="chips cat-per">${[['m', L('This month', 'Цей місяць')], ['3', '3M'], ['all', L('All time', 'Весь час')]].map(([k, l]) => `<button class="chip ${k === per ? 'viol' : ''}" data-cp="${k}">${l}</button>`).join('')}</div><div id="catBody">${catBody(cat, per)}</div>`,
    onOk() { closeOverlay(); txModal(null, cat); return false; }
  });
  modalHook = k => { $$('[data-cp]').forEach(c => c.classList.toggle('viol', c.dataset.cp === k)); const b = $('#catBody'); b.innerHTML = catBody(cat, k); b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap'); catAnim(); };
  catAnim();
}

/* ---------- AI runway forecast: how long does the emergency fund last? ----------
   burn  = average monthly spending of the last 3 full months (current month if there is no history)
   fund  = checking + savings (liquid cash)       runway = fund / burn
   with the current saving rate  s = income − burn:  fund(k) = fund + s·k , target = 6·burn            */
function runway() {
  const hist = [1, 2, 3].map(i => mk(addM(-i))).filter(m => monthSum(m, 'expense') > 0), base = hist.length ? hist : [CUR_M];
  const burn = base.reduce((a, m) => a + monthSum(m, 'expense'), 0) / base.length, inc = base.reduce((a, m) => a + monthSum(m, 'income'), 0) / base.length;
  const fund = bal('chk') + bal('sav'), save = inc - burn, target = burn * 6, months = burn > 0 ? fund / burn : Infinity;
  const toTarget = save > 0 && fund < target ? Math.ceil((target - fund) / save) : 0, lasts = save < 0 ? fund / -save : Infinity;
  const tone = months < 3 ? ['over', 'down', L('Low buffer', 'Малий запас')] : months < 6 ? ['near', 'warn', L('Building', 'Накопичення')] : ['ok', 'up', L('Healthy', 'Надійно')];
  const mo = n => n.toFixed(1) + ' ' + L('months', 'міс.');
  let text;
  if (!(burn > 0)) text = L('No spending recorded yet, so there is nothing to base a forecast on. Add a few expenses first.', 'Витрат ще немає, тому прогноз будувати нема з чого. Додайте кілька витрат.');
  else if (save < 0) text = L(`You spend ${fmt(-save)} more than you earn each month. At this rate the fund lasts ${mo(lasts)}. Without any income it lasts ${mo(months)}.`, `Ви витрачаєте на ${fmt(-save)} більше, ніж заробляєте. При такому темпі запас вистачить на ${mo(lasts)}. Без доходу — на ${mo(months)}.`);
  else if (fund >= target) text = L(`The fund already covers 6 months of spending. Saving ${fmt(save)} a month adds about ${(save / burn).toFixed(1)} months of runway every month.`, `Запас уже покриває 6 місяців витрат. Заощаджуючи ${fmt(save)} на місяць, ви додаєте близько ${(save / burn).toFixed(1)} міс. запасу щомісяця.`);
  else if (save > 0) text = L(`Without income the fund lasts ${mo(months)}. Saving ${fmt(save)} a month, you reach a 6-month cushion (${fmt(target)}) in ${toTarget} months.`, `Без доходу запас вистачить на ${mo(months)}. Заощаджуючи ${fmt(save)} на місяць, ви досягнете 6-місячної подушки (${fmt(target)}) за ${toTarget} міс.`);
  else text = L(`Income matches spending, so the fund stays flat at ${fmt(fund)}. Without income it lasts ${mo(months)}.`, `Доходи дорівнюють витратам, запас залишається на рівні ${fmt(fund)}. Без доходу його вистачить на ${mo(months)}.`);
  return { burn, inc, fund, save, target, months, toTarget, tone, text };
}
function runwayCard() {
  const r = runway(), shown = isFinite(r.months) ? r.months.toFixed(1) : '0.0';
  return `<div class="card runway"><div class="row" style="justify-content:space-between"><h3>${L('AI runway forecast', 'AI-прогноз запасу міцності')}</h3><span class="pill ${r.tone[1]}">${r.tone[2]}</span></div>
<div class="rw-grid"><div class="rw-main"><span class="lbl">${L('Emergency fund lasts', 'Резервного фонду вистачить на')}</span><span class="big num"><span class="roll num" data-k="rw_m" data-v="${shown}"></span> <small class="lbl">${L('months', 'міс.')}</small></span><div class="bar ${r.tone[0]}" style="margin:6px 0 4px"><i data-w="${Math.min(r.months / 6 * 100, 100) || 0}"></i></div><span class="lbl">${L('Target: 6 months of spending', 'Ціль: 6 місяців витрат')}</span></div>
<div class="rw-stats"><div><span class="lbl">${L('Burn rate', 'Темп витрат')}</span><b class="num">${roll('rw_b', r.burn, 2)}<small class="lbl"> ${L('/mo', '/міс.')}</small></b></div><div><span class="lbl">${L('Emergency fund', 'Резервний фонд')}</span><b class="num">${roll('rw_f', r.fund)}</b></div><div><span class="lbl">${L('Monthly saving', 'Щомісячні заощадження')}</span><b class="num ${r.save >= 0 ? 't-in' : 't-out'}">${roll('rw_s', r.save, 0, true)}</b></div></div>
<div class="rw-chart"><canvas id="rw"></canvas></div></div>
<p class="rw-text"><span class="badge viol">AI</span> ${r.text}</p><p class="lbl formula">${L('Runway = (checking + savings) ÷ average monthly spending of the last 3 months', 'Запас = (поточний + накопичувальний рахунок) ÷ середні місячні витрати за 3 місяці')}</p></div>`;
}
function runwayInit() {
  if (!$('#rw')) return; const r = runway(), lab = Array.from({ length: 13 }, (_, k) => k ? '+' + k + L('m', 'міс') : L('Now', 'Зараз'));
  const g = $('#rw').getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, 'rgba(52,211,153,.28)'); gr.addColorStop(1, 'rgba(52,211,153,0)');
  mkChart('rw', { type: 'line', data: { labels: lab, datasets: [{ label: L('At current saving rate', 'При поточних заощадженнях'), data: lab.map((_, k) => Math.max(0, r.fund + r.save * k)), borderColor: '#00e676', backgroundColor: 'transparent', fill: false, tension: .3, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 4 }, { label: L('No income', 'Без доходу'), data: lab.map((_, k) => Math.max(0, r.fund - r.burn * k)), borderColor: '#ff2e55', borderDash: [6, 5], tension: .3, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4 }] }, options: { interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 5 } }, y: { beginAtZero: true, grid: { color: cssv('--grid') }, ticks: { maxTicksLimit: 4, callback: v => fmt(v) } } } } });
}

V.budgets = () => {
  const tot = sum(S.budgets.map(b => ({ amt: b.limit }))), sp = sum(S.budgets.map(b => ({ amt: spentCat(b.cat) })));
  const k = (l, v) => `<div class="card"><span class="lbl">${l}</span><span class="big">${v}</span></div>`;
  return `${head('Budgets', 'Monthly limits by category, tracked live.', `<button class="btn primary" data-act="newBud">+ New budget</button>`)}
<div class="grid g3">${k('Total budgeted', roll('b1', tot))}${k('Spent this month', roll('b2', sp))}${k('Remaining allowance', roll('b3', tot - sp))}</div>
<div class="grid g3">${S.budgets.map(b => { const s = spentCat(b.cat), p = s / b.limit * 100, st = status(p); return `<div class="card hit" data-act="cat" data-id="${b.cat}" tabindex="0" role="button" aria-label="${L('Open', 'Відкрити')} ${tt(b.cat)}"><div class="row" style="justify-content:space-between"><h3>${b.cat}</h3><span class="pill ${st[2]}">${st[1]}</span></div><div class="tn"><b class="num sens">${fmt(s)}</b> <span class="lbl">of <span class="sens">${fmt(b.limit)}</span> · ${Math.round(p)}%</span></div><br><div class="bar ${st[0]}"><i data-w="${Math.min(p, 100)}"></i></div><br><div class="row"><button class="btn sm" data-act="editBud" data-id="${b.id}">Edit</button><button class="btn sm danger" data-act="delBud" data-id="${b.id}">Delete</button><span class="lbl hint">${L('View transactions', 'Переглянути транзакції')}</span></div></div>`; }).join('') || '<div class="card empty">Create your first budget to start tracking.</div>'}</div>`;
};
function budModal(id) {
  const b = S.budgets.find(x => x.id === id) || { cat: EXP.find(c => !S.budgets.some(x => x.cat === c)) || 'Food', limit: '' };
  modal({ title: id ? 'Edit budget' : 'New budget', body: `<div class="form"><label>Category<select class="fld" id="m_c">${opts(EXP, b.cat)}</select></label><label>Monthly limit (USD)<input class="fld" id="m_l" type="number" min="1" value="${b.limit}"></label></div>`, onOk() {
    const n = { cat: $('#m_c').value, limit: +$('#m_l').value }; if (!(n.limit > 0)) { toast('Enter a limit above 0.'); return false; }
    if (S.budgets.some(x => x.cat === n.cat && x.id !== id)) { toast('That category already has a budget.'); return false; }
    id ? Object.assign(b, n) : S.budgets.push({ id: uid(), ...n }); save(); render(); toast('Budget saved');
  }});
}

V.goals = () => `${head('Savings goals', 'Set a target, add funds, watch it fill.', `<button class="btn primary" data-act="newGoal">+ New goal</button>`)}
<div class="grid g3">${S.goals.map(g => { const p = Math.min(g.saved / g.target * 100, 100), done = g.saved >= g.target; return `<div class="card"><div class="goal"><div class="ring" style="--p:${ringCache[g.id] || 0}" data-p="${p}" data-k="${g.id}"><span class="cnt" data-from="${Math.round(ringCache[g.id] || 0)}" data-n="${Math.round(p)}">${Math.round(ringCache[g.id] || 0)}%</span></div><div><h3 style="margin:0">${esc(g.name)}</h3><div class="tn"><b class="sens">${fmt(g.saved)}</b> <span class="lbl">of <span class="sens">${fmt(g.target)}</span></span></div>${done ? '<span class="pill up">Goal reached</span>' : `<span class="lbl sens">${fmt(g.target - g.saved)} to go</span>`}</div></div><br><div class="row"><button class="btn sm primary" data-act="fund" data-id="${g.id}">Add funds</button><button class="btn sm" data-act="editGoal" data-id="${g.id}">Edit</button><button class="btn sm danger" data-act="delGoal" data-id="${g.id}">Delete</button></div></div>`; }).join('') || '<div class="card empty">No goals yet. Create one to get started.</div>'}</div>`;
function goalModal(id) {
  const g = S.goals.find(x => x.id === id) || { name: '', target: '', saved: 0 };
  modal({ title: id ? 'Edit goal' : 'New goal', body: `<div class="form"><label>Goal name<input class="fld" id="m_n" value="${esc(g.name)}" placeholder="e.g. House deposit"></label><div class="fr"><label>Target (USD)<input class="fld" id="m_t" type="number" min="1" value="${g.target}"></label><label>Saved so far<input class="fld" id="m_s" type="number" min="0" value="${g.saved}"></label></div></div>`, onOk() {
    const n = { name: $('#m_n').value.trim(), target: +$('#m_t').value, saved: +$('#m_s').value || 0 }; if (!n.name || !(n.target > 0)) { toast('Add a name and a target above 0.'); return false; }
    id ? Object.assign(g, n) : S.goals.push({ id: uid(), ...n }); save(); render(); toast('Goal saved');
  }});
}
function fundModal(id) {
  const g = S.goals.find(x => x.id === id);
  modal({ title: 'Add funds to ' + esc(g.name), ok: 'Add funds', body: `<div class="chips" style="margin-bottom:14px">${[25, 50, 100, 250].map(v => `<button class="chip" data-fund="${v}">+$${v}</button>`).join('')}</div><label class="lbl">Amount (USD)<input class="fld" id="f_amt" type="number" min="1" placeholder="0"></label>`, onOk() {
    const a = +$('#f_amt').value; if (!(a > 0)) { toast('Enter an amount above 0.'); return false; } g.saved += a; save(); render(); toast('Funds added');
  }});
}

/* ---------- AI advisor (local rule engine) ---------- */
function analyse() {
  if (!S.tx.length) return { sc: 0, note: L('Add your first transactions and I will score your financial health.', 'Додайте перші транзакції, і я оціню ваше фінансове здоров’я.'), ins: [['info', L('Add income and expenses to unlock personal insights.', 'Додайте доходи й витрати, щоб побачити персональні інсайти.')]], rate: 0, inc: 0, exp: 0, over: [], near: [], top: null };
  const inc = monthSum(CUR_M, 'income'), exp = monthSum(CUR_M, 'expense'), rate = inc ? (inc - exp) / inc * 100 : 0, ins = [];
  let sc = Math.max(0, Math.min(40, rate / S.profile.rate * 40));
  const over = S.budgets.filter(b => spentCat(b.cat) >= b.limit), near = S.budgets.filter(b => { const p = spentCat(b.cat) / b.limit; return p >= .8 && p < 1; });
  sc += S.budgets.length ? 30 * (1 - over.length / S.budgets.length) : 15;
  sc += S.goals.length ? 15 * S.goals.reduce((s, g) => s + Math.min(g.saved / g.target, 1), 0) / S.goals.length : 7;
  const pe = monthSum(mk(addM(-1)), 'expense'); sc += pe ? Math.max(0, 15 - Math.abs(exp - pe) / pe * 30) : 8; sc = Math.round(Math.min(100, sc));
  ins.push([rate >= S.profile.rate ? 'up' : 'warn', L(`Your savings rate is ${pct(rate)} against a ${S.profile.rate}% target.`, `Ваша норма заощаджень — ${pct(rate)} при цілі ${S.profile.rate}%.`)]);
  over.forEach(b => ins.push(['down', L(`${b.cat} is over budget by ${fmt(spentCat(b.cat) - b.limit)}.`, `Бюджет «${tt(b.cat)}» перевищено на ${fmt(spentCat(b.cat) - b.limit)}.`)]));
  near.forEach(b => ins.push(['warn', L(`${b.cat} has used ${Math.round(spentCat(b.cat) / b.limit * 100)}% of its budget.`, `У категорії «${tt(b.cat)}» використано ${Math.round(spentCat(b.cat) / b.limit * 100)}% бюджету.`)]));
  const top = EXP.map(c => [c, spentCat(c)]).sort((a, b) => b[1] - a[1])[0]; if (top && exp) ins.push(['info', L(`${top[0]} is your largest category at ${pct(top[1] / exp * 100)} of spending.`, `«${tt(top[0])}» — найбільша категорія: ${pct(top[1] / exp * 100)} витрат.`)]);
  const fx = sum(recur().map(r => ({ amt: r.a }))); ins.push(['viol', L(`Fixed bills total ${fmt(fx, 2)} a month, ${pct(inc ? fx / inc * 100 : 0)} of income.`, `Фіксовані платежі — ${fmt(fx, 2)} на місяць, ${pct(inc ? fx / inc * 100 : 0)} доходу.`)]);
  const done = S.goals.filter(g => g.saved >= g.target).length; if (done) ins.push(['up', L(`${done} savings goal${done > 1 ? 's' : ''} reached.`, `Досягнуто цілей накопичень: ${done}.`)]);
  const note = sc >= 80 ? L('Excellent. Your habits are strong and consistent.', 'Відмінно. Ваші звички сильні й стабільні.') : sc >= 60 ? L('Solid. A few tweaks could move you into the top tier.', 'Добре. Кілька змін підвищать ваш рівень.') : sc >= 40 ? L('Fair. Focus on budgets that are over their limit.', 'Непогано. Зверніть увагу на бюджети, що перевищені.') : L('Needs attention. Start by trimming your largest variable category.', 'Потрібна увага. Почніть зі скорочення найбільшої змінної категорії.');
  return { sc, note, ins, rate, inc, exp, over, near, top };
}
function reply(q) {
  const a = analyse(), s = q.toLowerCase();
  if (/runway|burn|emergency|rainy|запас|подушк|резерв/.test(s)) { const r = runway(); return L(`Burn rate: ${fmt(r.burn, 2)} a month. Emergency fund (checking + savings): ${fmt(r.fund)}.\nRunway: ${isFinite(r.months) ? r.months.toFixed(1) : '0.0'} months without income.\n`, `Темп витрат: ${fmt(r.burn, 2)} на місяць. Резервний фонд (поточний + накопичувальний): ${fmt(r.fund)}.\nЗапас: ${isFinite(r.months) ? r.months.toFixed(1) : '0.0'} міс. без доходу.\n`) + r.text; }
  if (/forecast|5.?year|project|прогноз/.test(s)) { const c = Math.max(0, a.inc - a.exp), r = invRate(), P = bal('inv'), end = fv(P, c, r, 5), put = P + c * 60, tot = netWorth() - P + end, rp = (r * 100).toFixed(1); return L(`Formula: FV = P·(1+i)ⁿ + C·((1+i)ⁿ−1)/i, where i = (1+r)^(1/12) − 1.\nWith the Investment Vault at ${fmt(P)}, ${fmt(c)} invested every month and a ${rp}% annual return, it grows to ${fmt(end)} in 5 years (${fmt(put)} contributed + ${fmt(end - put)} interest). Your total net worth would be about ${fmt(tot)}. Try other scenarios in Analytics.`, `Формула: FV = P·(1+i)ⁿ + C·((1+i)ⁿ−1)/i, де i = (1+r)^(1/12) − 1.\nПри Інвестиційному сховищі ${fmt(P)}, щомісячному внеску ${fmt(c)} і дохідності ${rp}% річних воно зросте до ${fmt(end)} за 5 років (${fmt(put)} внесків + ${fmt(end - put)} відсотків). Загальний капітал складе близько ${fmt(tot)}. Спробуйте інші сценарії в Аналітиці.`); }
  if (/budget|audit|бюджет|перевір/.test(s)) return S.budgets.length ? S.budgets.map(b => { const p = spentCat(b.cat) / b.limit * 100; return `${tt(b.cat)}: ${Math.round(p)}% ${L('used', 'використано')} (${tt(status(p)[1])})`; }).join('\n') : L('You have no budgets yet. Create one in Budgets.', 'Бюджетів ще немає. Створіть їх у розділі «Бюджети».');
  if (/save|saving|заоща|зберіг|накоп/.test(s)) return L(`You save ${pct(a.rate)} of income. ${a.top ? `Trimming ${a.top[0]} by 10% would free about ${fmt(a.top[1] * .1)} a month.` : ''} Also consider automating a transfer to High-Yield Savings on payday.`, `Ви заощаджуєте ${pct(a.rate)} доходу. ${a.top ? `Якщо скоротити «${tt(a.top[0])}» на 10%, звільниться близько ${fmt(a.top[1] * .1)} на місяць.` : ''} Також налаштуйте автоперевід на накопичувальний рахунок у день зарплати.`);
  if (/spend|analy|витрат|аналіз/.test(s)) return L(`This month you spent ${fmt(a.exp)} against ${fmt(a.inc)} income. ${a.top ? `${a.top[0]} leads at ${fmt(a.top[1])}.` : ''} ${a.over.length ? a.over.length + ' budget(s) are over limit.' : 'No budgets are over limit.'}`, `Цього місяця ви витратили ${fmt(a.exp)} при доході ${fmt(a.inc)}. ${a.top ? `Лідирує «${tt(a.top[0])}»: ${fmt(a.top[1])}.` : ''} ${a.over.length ? 'Бюджетів із перевищенням: ' + a.over.length + '.' : 'Перевищених бюджетів немає.'}`);
  return L('I can analyse spending, audit budgets, suggest savings and run a 5-year forecast. Try one of the prompts above.', 'Я можу проаналізувати витрати, перевірити бюджети, підказати, як заощадити, і зробити прогноз на 5 років. Спробуйте одну з підказок вище.');
}
function aiTransactionSection() {
  return `<section class="card ai-draft-panel" aria-labelledby="aiDraftTitle">
    <h3 id="aiDraftTitle">${L('AI transaction entry', 'ШІ-введення транзакцій')}</h3>
    <form id="aiDraftForm">
      <label class="lbl" for="aiDraftInput">${L('Describe one expense or income', 'Опиши одну витрату або дохід')}</label>
      <div class="row ai-draft-row">
        <input class="fld" id="aiDraftInput" autocomplete="off" maxlength="500" required
          placeholder="${L('e.g. spent 350 UAH on groceries', 'Наприклад, витратив 350 грн на продукти')}">
        <button class="btn primary" type="submit" id="aiDraftSend">${L('Prepare transaction', 'Підготувати транзакцію')}</button>
      </div>
      <p class="lbl">${L('Cloudflare AI receives the text, display currency and date. Review the draft before saving.', 'Cloudflare AI отримує введений текст, валюту та дату. Перевір чернетку перед збереженням.')}</p>
      <p class="lbl" id="aiDraftStatus" role="status"></p>
    </form>
  </section>`;
}

function aiDraft(value, today) {
  if (!value || !Object.hasOwn(RATE, value.currency) || !Number.isFinite(value.amount) ||
      value.amount <= 0 || value.amount > 10000000 || typeof value.note !== 'string') return null;
  const allowed = value.type === 'expense' ? EXP : value.type === 'income' ? INC : [];
  if (!allowed.includes(value.category) || !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
      ymd(new Date(value.date + 'T12:00:00')) !== value.date || value.date > today) return null;
  const amt = Math.round(value.amount / RATE[value.currency] * 100) / 100;
  if (!(amt > 0)) return null;
  return { type: value.type, cat: value.category, note: value.note.trim().slice(0, 160), amt, date: value.date, acct: 'chk' };
}

function bindAiDraft() {
  const form = $('#aiDraftForm'), input = $('#aiDraftInput'), button = $('#aiDraftSend'), status = $('#aiDraftStatus');
  if (location.protocol === 'file:') {
    button.disabled = true;
    status.textContent = L('AI entry is available on the published website.', 'ШІ-введення доступне на опублікованому сайті.');
    return;
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const text = input.value.trim(), today = ymd(new Date());
    if (!text || button.disabled) return;
    button.disabled = true;
    status.textContent = L('Preparing a draft…', 'Готуємо чернетку…');
    try {
      const response = await fetch('/api/finance-ai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, today, currency: S.set.cur }),
        signal: AbortSignal.timeout(25000)
      });
      if (!form.isConnected) return;
      if (response.status === 429) {
        status.textContent = L('AI is temporarily limited. Try again later.', 'Тимчасове обмеження ШІ. Спробуй пізніше.');
        return;
      }
      if (!response.ok) throw new Error('AI unavailable');
      const data = await response.json(), draft = aiDraft(data.proposal, today);
      if (!form.isConnected) return;
      if (!draft) {
        status.textContent = L('Specify one expense or income, its amount and currency.', 'Вкажи одну витрату або дохід, суму і валюту.');
        return;
      }
      status.textContent = L('Draft ready. Check the fields before saving.', 'Чернетка готова. Перевір поля перед збереженням.');
      txModal(undefined, undefined, draft);
    } catch {
      if (form.isConnected) status.textContent = L('AI is unavailable. You can still use the regular form.', 'ШІ недоступний. Можна скористатися звичайною формою.');
    } finally {
      if (form.isConnected) button.disabled = false;
    }
  };
}

V.advisor = () => { const a = analyse(), rwc = runwayCard(), col = a.sc >= 70 ? 'var(--em)' : a.sc >= 45 ? 'var(--amber)' : 'var(--rose)'; return `${head('AI Financial Advisor', L('Enter a transaction with AI or explore your finances with local analysis.', 'Введи транзакцію за допомогою ШІ або переглянь локальний аналіз фінансів.'))}
${aiTransactionSection()}
<div class="grid">${rwc}</div>
<div class="grid g2"><div class="card"><h3>Financial health score</h3><div class="score" style="color:${col}"><span class="roll num" data-k="score" data-v="${a.sc}"></span><small class="lbl"> / 100</small></div><div class="bar ${a.sc >= 70 ? 'ok' : a.sc >= 45 ? 'near' : 'over'}" style="margin:12px 0"><i data-w="${a.sc}"></i></div><p class="lbl">${a.note}</p><br><h3>Smart insights</h3>${a.ins.map(i => `<div class="ins"><span class="pill ${i[0]}">●</span><span>${i[1]}</span></div>`).join('')}</div>
<div class="card advisor-chat"><h3>Ask the advisor</h3><div class="chat" id="chat"><div class="msg">Hi ${esc(firstName())}. Ask me about your spending, budgets or forecast.</div></div><div class="chips" style="margin-bottom:10px">${['Analyze my spending', 'How can I save more?', 'Audit my budgets', '5-year forecast', 'Emergency fund runway'].map(c => `<button class="chip" data-act="ask" data-id="${c}">${c}</button>`).join('')}</div><div class="row"><input class="fld" id="aq" placeholder="Type a question" style="flex:1"><button class="btn primary" data-act="askBox">Send</button></div></div></div>`; };
V.advisor.after = () => { runwayInit(); bindAiDraft(); };
function ask(q) {
  if (!q.trim()) return; const c = $('#chat'); c.insertAdjacentHTML('beforeend', `<div class="msg u">${esc(q)}</div>`);
  const b = document.createElement('div'); b.className = 'msg'; c.append(b); c.scrollTop = c.scrollHeight;
  const done = () => { b.textContent = reply(q); c.scrollTop = c.scrollHeight; };
  if (animOK()) { b.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>'; setTimeout(done, 650); } else done();
}

V.profile = () => `${head('Profile', 'Changes apply instantly across the app.')}<div class="card" style="max-width:560px"><div class="form"><label>Full name<input class="fld" id="p_n" placeholder="${defaultName()}" value="${esc(S.profile.name)}"></label><label>Email<input class="fld" id="p_e" type="email" value="${esc(S.profile.email)}"></label><div class="fr"><label>Target savings rate (%)<input class="fld" id="p_r" type="number" min="1" max="90" value="${S.profile.rate}"></label></div></div></div>`;
V.profile.after = () => { const u = () => { S.profile = { ...S.profile, name: $('#p_n').value.trim(), email: $('#p_e').value, rate: Math.max(1, +$('#p_r').value || 20) }; save(); sidebar(); }; $$('#view .fld').forEach(e => e.oninput = u); };

const sw = (k, l, d) => `<div class="set"><div><b>${l}</b><br><span class="lbl">${d}</span></div><button class="sw ${S.set[k] ? 'on' : ''}" data-act="sw" data-id="${k}" role="switch" aria-checked="${!!S.set[k]}" aria-label="${l}"></button></div>`;
const GMAIL_ORIGIN = 'https://moneymind-82o.pages.dev';
const GMAIL_CLIENT_ID = '306781425635-d0rr2kgnq8tsqgbbhb8an5r3erqduo4l.apps.googleusercontent.com';
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';
let gmailSession = null, gmailLoading = null, gmailSending = false;

function gmailDeliveryFields() {
  return `<div class="gmail-delivery" id="gmailDelivery" hidden>
    <label class="lbl" for="gmailRecipient">${L('Report recipient', 'Email отримувача звіту')}</label>
    <input class="fld" id="gmailRecipient" type="email" required autocomplete="email" value="${esc(S.profile.email || '')}">
  </div>`;
}

function googleIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  if (!gmailLoading) {
    gmailLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      const failed = () => { script.remove(); reject(new Error('Google Identity failed')); };
      script.onload = () => window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : failed();
      script.onerror = failed;
      document.head.append(script);
    }).catch(error => { gmailLoading = null; throw error; });
  }
  return gmailLoading;
}

function mimeBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

function gmailRawReport(address, report) {
  const subject = mimeBase64(report.split('\n', 1)[0]);
  const body = mimeBase64(report).match(/.{1,76}/g).join('\r\n');
  const message = [
    'To: ' + address, 'Subject: =?UTF-8?B?' + subject + '?=', 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', body
  ].join('\r\n');
  return mimeBase64(message).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function requestGmailSession(identity) {
  return new Promise((resolve, reject) => {
    const client = identity.initTokenClient({
      client_id: GMAIL_CLIENT_ID,
      scope: GMAIL_SCOPE,
      include_granted_scopes: false,
      callback(response) {
        if (response.error || !response.access_token || !identity.hasGrantedAllScopes(response, GMAIL_SCOPE)) {
          reject(new Error('Gmail access not granted'));
          return;
        }
        resolve({ token: response.access_token, expires: Date.now() + Number(response.expires_in) * 1000 - 5000 });
      },
      error_callback: reject
    });
    client.requestAccessToken({ prompt: '' });
  });
}

function bindGmailDelivery() {
  const panel = $('#gmailDelivery'), recipient = $('#gmailRecipient');
  const send = $('#gmailSend'), status = $('#gmailStatus');
  const supported = location.origin === GMAIL_ORIGIN;
  const loadIdentity = () => googleIdentity().catch(() => {
    status.textContent = L('Google sign-in did not load. Click Send report now to retry.', 'Вхід Google не завантажився. Натисни «Надіслати звіт зараз», щоб повторити спробу.');
  });
  send.disabled = gmailSending;
  send.setAttribute('aria-busy', String(gmailSending));
  if (supported) loadIdentity();

  send.onclick = async () => {
    if (gmailSending) return;
    if (!supported) {
      status.textContent = L('Open the published MoneyMind site to send directly with Gmail.', 'Відкрий опублікований MoneyMind, щоб надіслати звіт через Gmail.');
      return;
    }
    const email = recipient.value.trim();
    if (!email || email === 'alex@moneymind.app' || !recipient.checkValidity()) {
      if (email === 'alex@moneymind.app') recipient.value = '';
      panel.hidden = false;
      status.textContent = L('Enter your email to receive the report.', 'Вкажи свою електронну пошту, щоб отримати звіт.');
      recipient.focus();
      return;
    }
    if (S.profile.email !== email) {
      S.profile.email = email;
      save();
    }
    panel.hidden = true;

    const needsSession = !gmailSession || gmailSession.expires <= Date.now();
    const identity = window.google?.accounts?.oauth2;
    if (needsSession && !identity) {
      status.textContent = L('Google sign-in is loading. Click Send report now again in a moment.', 'Вхід Google завантажується. За мить натисни «Надіслати звіт зараз» знову.');
      loadIdentity();
      return;
    }

    gmailSending = send.disabled = true;
    send.setAttribute('aria-busy', 'true');
    try {
      const raw = gmailRawReport(email, reportText());
      if (needsSession) {
        status.textContent = L('If Google opens a window, finish signing in to send the report.', 'Якщо Google відкриє вікно, заверши вхід для надсилання звіту.');
        try {
          gmailSession = await requestGmailSession(identity);
        } catch {
          status.textContent = L('Gmail sign-in was not completed. Try again to send the report.', 'Вхід у Gmail не завершено. Повтори спробу, щоб надіслати звіт.');
          return;
        }
      }
      status.textContent = L('Sending the report…', 'Надсилаємо звіт…');
      const result = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + gmailSession.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }),
        signal: AbortSignal.timeout(25000)
      });
      if (result.status === 401) {
        gmailSession = null;
        status.textContent = L('Your Gmail session expired. Click Send report now to reconnect.', 'Сеанс Gmail закінчився. Натисни «Надіслати звіт зараз», щоб підʼєднатися знову.');
        return;
      }
      if (!result.ok) throw new Error('Gmail request failed');
      status.textContent = L('Gmail accepted the report for delivery.', 'Gmail прийняв звіт до відправлення.');
    } catch {
      status.textContent = L('Gmail did not confirm sending. Check Sent before retrying.', 'Gmail не підтвердив відправлення. Перед повторною спробою перевір «Надіслані».');
    } finally {
      gmailSending = false;
      const currentSend = $('#gmailSend');
      if (currentSend) {
        currentSend.disabled = false;
        currentSend.setAttribute('aria-busy', 'false');
      }
    }
  };
}

V.settings = () => `${head('Settings', 'Make MoneyMind yours and manage your data.')}<div class="grid g2"><div class="card"><div class="set"><div><b>Language</b><br><span class="lbl">Interface language</span></div><select class="fld" id="langSel" style="width:130px"><option value="en" ${lang() === 'en' ? 'selected' : ''}>English</option><option value="uk" ${lang() === 'uk' ? 'selected' : ''}>Українська</option></select></div><div class="set"><div><b>Currency</b><br><span class="lbl">Display currency for all amounts</span></div><select class="fld" id="curSel" style="width:110px">${opts(Object.keys(RATE), S.set.cur)}</select></div><div class="set"><div><b>${L('Investment return', 'Інвестиційна дохідність')}</b><br><span class="lbl">${L('Annual % used by the Investment Vault and forecasts', 'Річний % для Інвестиційного сховища та прогнозів')}</span></div><input class="fld" id="invSel" type="number" min="0" max="30" step=".5" style="width:90px" value="${S.set.invRate ?? 7}"></div>${sw('theme', 'Light theme', 'Switch between dark and light')}${sw('anim', 'Animations', 'Smooth transitions, rolling numbers and charts')}${sw('privacy', 'Privacy mode', 'Blur balances until you hover')}</div>
<div class="card"><h3>Your data</h3><div class="row report-actions"><button class="btn" data-act="csv">Export CSV</button><button class="btn" data-act="json">Export JSON backup</button><button class="btn primary" type="button" id="gmailSend" aria-describedby="gmailStatus">Send report now</button><button class="btn" type="button" data-act="reportPreview">Preview report</button><button class="btn" data-act="report">Download report</button><button class="btn" data-act="restore">Restore demo data</button><button class="btn danger" data-act="reset">Reset everything</button><button class="btn danger" data-act="clear">Clear all data</button></div><p class="lbl" id="gmailStatus" role="status"></p><p class="lbl"><br>Your records are saved in this browser. Google may ask you to sign in when you send a report.</p>${gmailDeliveryFields()}</div></div>`;
V.settings.after = () => {
  $('#invSel').onchange = e => { S.set.invRate = Math.min(30, Math.max(0, +e.target.value || 0)); if (S.fc) S.fc[1] = S.set.invRate; save(); render(); toast(L('Return updated: ', 'Дохідність оновлено: ') + S.set.invRate + '%'); };
  $('#langSel').onchange = e => setLang(e.target.value);
  const currency = $('#curSel');
  currency.onchange = e => { S.set.cur = e.target.value; save(); render(); };
  currency.closest('.set').insertAdjacentHTML('afterend', '<p id="nbuRateStatus" class="lbl" style="margin:8px 0 12px" role="status"></p>');
  window.showNbuRateSource?.();
  bindGmailDelivery();
};
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500); }

function billModal() {
  modal({ title: 'Add recurring bill', ok: 'Add bill', body: `<div class="form"><label>Name<input class="fld" id="b_n" placeholder="e.g. Rent"></label><div class="fr"><label>Amount (USD)<input class="fld" id="b_a" type="number" min="0.01" step="0.01"></label><label>Day of month<input class="fld" id="b_d" type="number" min="1" max="28" value="1"></label></div></div>`, onOk() {
    const n = $('#b_n').value.trim(), a = +$('#b_a').value, d = Math.round(+$('#b_d').value); if (!n || !(a > 0) || d < 1 || d > 28) { toast('Add a name, an amount above 0 and a day from 1 to 28.'); return false; }
    S.recur.push({ id: uid(), n, a, d }); save(); render(); toast('Bill added');
  }});
}
function reportText() {
  const a = analyse(), p = S.profile, m = now.toLocaleString(LOC(), { month: 'long', year: 'numeric' });
  const o = [L(`MoneyMind report - ${m}`, `Звіт MoneyMind - ${m}`), L(`Prepared for ${profileName()}`, `Підготовано для ${profileName()}`), '', `${L('Net worth', 'Капітал')}: ${fmt(netWorth(), 2)}`, `${L('Income this month', 'Дохід за місяць')}: ${fmt(a.inc, 2)}`, `${L('Expenses this month', 'Витрати за місяць')}: ${fmt(a.exp, 2)}`, `${L('Net savings', 'Чисті заощадження')}: ${fmt(a.inc - a.exp, 2)} (${pct(a.rate)} ${L('savings rate, target', 'норма заощаджень, ціль')} ${p.rate}%)`, `${L('Health score', 'Індекс здоров’я')}: ${a.sc}/100`];
  if (S.budgets.length) { o.push('', L('Budgets:', 'Бюджети:')); S.budgets.forEach(b => o.push(`- ${tt(b.cat)}: ${fmt(spentCat(b.cat))} / ${fmt(b.limit)} (${Math.round(spentCat(b.cat) / b.limit * 100)}%)`)); }
  if (S.goals.length) { o.push('', L('Savings goals:', 'Цілі накопичень:')); S.goals.forEach(g => o.push(`- ${tt(g.name)}: ${fmt(g.saved)} / ${fmt(g.target)} (${Math.round(g.saved / g.target * 100)}%)`)); }
  o.push('', L('Insights:', 'Інсайти:')); a.ins.forEach(i => o.push('- ' + i[1])); return o.join('\n');
}
function downloadReport(report = reportText()) {
  download('moneymind-report.txt', report, 'text/plain;charset=utf-8');
}
function previewReport() {
  const report = reportText();
  modal({
    title: L('Report preview', 'Перегляд звіту'),
    body: `<textarea class="fld report-text sens" id="reportText" readonly aria-label="${L('Report text', 'Текст звіту')}"></textarea>
      <div class="row report-tools"><button type="button" class="btn sm" data-act="reportCopy">${L('Copy text', 'Скопіювати текст')}</button></div>`,
    wide: true,
    ok: L('Download report', 'Завантажити звіт'),
    cancel: L('Close', 'Закрити'),
    onOk: () => { downloadReport(report); return false; }
  });
  $('#reportText').value = report;
}
async function copyReport() {
  const field = $('#reportText');
  if (!field) return;
  try {
    await navigator.clipboard.writeText(field.value);
    toast(L('Report copied.', 'Звіт скопійовано.'));
  } catch {
    field.focus();
    field.select();
    toast(L('Report text selected. Use Copy to continue.', 'Текст звіту виділено. Скористайся командою «Копіювати».'));
  }
}
function onboard(pf = {}) {
  const o = $('#overlay'); o.hidden = false; document.removeEventListener('keydown', modalKey);
  o.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="obT"><div class="row" style="justify-content:space-between;margin-bottom:16px"><div class="brand" style="padding:0"><img class="logo mm-mark" alt="" width="32" height="32" src="assets/moneymind-96.png"><b>MoneyMind</b></div><span class="chips"><button class="chip ${lang() === 'en' ? 'viol' : ''}" data-m="l_en">English</button><button class="chip ${lang() === 'uk' ? 'viol' : ''}" data-m="l_uk">Українська</button></span></div><h2 id="obT">Welcome. Set up your workspace</h2><p class="lbl" style="margin-bottom:14px">You start from zero. Your data stays in this browser.</p><div class="form"><label>Full name<input class="fld" id="o_n" autocomplete="name" placeholder="${defaultName()}" value="${esc(pf.n || '')}"></label><label>Email<input class="fld" id="o_e" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(pf.e || '')}"></label><div class="lbl">Opening balances in USD (optional)</div><div class="fr" style="grid-template-columns:repeat(3,minmax(0,1fr))"><label>Checking<input class="fld" id="o_chk" type="number" min="0" placeholder="0"></label><label>Savings<input class="fld" id="o_sav" type="number" min="0" placeholder="0"></label><label>Investments<input class="fld" id="o_inv" type="number" min="0" placeholder="0"></label></div><label style="display:flex;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="o_r" checked> Let me email myself a monthly report</label></div><p class="lbl" id="o_err" style="color:var(--rose);min-height:20px;margin-top:8px"></p><div class="foot"><button class="btn" data-m="demo">Explore with demo data</button><button class="btn primary" data-m="go">Create workspace</button></div></div>`;
  const first = () => $('#o_n').value.trim().split(/\s+/)[0];
  const go = () => {
    const n = $('#o_n').value.trim(), e = $('#o_e').value.trim(), err = $('#o_err');
    if (!n) { err.textContent = 'Enter your name to continue.'; $('#o_n').focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(e)) { err.textContent = 'Enter a valid email, like you@example.com.'; $('#o_e').focus(); return; }
    S.profile = { ...S.profile, name: n, email: e, report: $('#o_r').checked }; S.open = { chk: +$('#o_chk').value || 0, sav: +$('#o_sav').value || 0, inv: +$('#o_inv').value || 0 }; S.onboarded = true; S.invStart = ymd(now); save(); quiz(0);
  };
  o.onclick = e => { const m = e.target.dataset.m; if (m === 'l_en' || m === 'l_uk') { const pf2 = { n: $('#o_n').value, e: $('#o_e').value }; setLang(m.slice(2)); onboard(pf2); } else if (m === 'go') go(); else if (m === 'demo') { const p = { name: $('#o_n').value.trim(), email: $('#o_e').value.trim() }; const language = lang(); S = demo(); S.lang = language; S.profile = { ...S.profile, ...p }; applySettings(); save(); closeOverlay(); render(); toast('Demo data loaded'); } };
  modalKey = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') go(); };
  document.addEventListener('keydown', modalKey); $('#o_n').focus();
}


/* ---------- setup quiz: turns a few answers into real data ---------- */
const QUIZ = [
  { t: 'What do you take home each month?', p: 'Your salary after tax. It is added as income every month.', f: [['sal', 'Monthly take-home (USD)'], ['salD', 'Pay day (1-28)', 1]] },
  { t: 'What do you pay for housing?', p: 'Rent or mortgage.', f: [['rent', 'Monthly rent or mortgage (USD)'], ['rentD', 'Due day (1-28)', 1]] },
  { t: 'Which fixed bills do you have?', p: 'Rough numbers are fine. They appear in Upcoming bills.', f: [['net', 'Internet and phone (USD)'], ['util', 'Utilities: power, water (USD)'], ['subs', 'Subscriptions (USD)']] },
  { t: 'What do you spend on daily life?', p: 'These become your monthly budgets.', f: [['food', 'Food and groceries (USD)'], ['trans', 'Transport (USD)'], ['fun', 'Entertainment and shopping (USD)']] },
  { t: 'Are you saving for something?', p: 'Optional. You can add more goals later.', f: [['gname', 'Goal name', 'text'], ['gt', 'Target amount (USD)']] }
];
let Q = { prev: true };
function quiz(i) {
  const o = $('#overlay'), st = QUIZ[i], last = i === QUIZ.length - 1; o.hidden = false;
  const fld = ([id, label, def, ty]) => { const text = def === 'text'; return `<label>${label}<input class="fld" id="q_${id}" type="${text ? 'text' : 'number'}" ${text ? 'placeholder="e.g. Emergency fund"' : 'min="0" step="any" placeholder="0"'} value="${esc(Q[id] ?? (typeof def === 'number' ? def : ''))}"></label>`; };
  o.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="qT"><div class="lbl" style="margin-bottom:8px">Question ${i + 1} of ${QUIZ.length}</div><div class="bar" style="margin-bottom:16px"><i style="width:${(i + 1) / QUIZ.length * 100}%"></i></div><h2 id="qT">${st.t}</h2><p class="lbl" style="margin-bottom:14px">${st.p}</p><div class="form">${st.f.map(fld).join('')}${last ? `<label style="display:flex;flex-direction:row;gap:8px;align-items:center"><input type="checkbox" id="q_prev" ${Q.prev ? 'checked' : ''}> Also fill last month with the same salary and bills</label>` : ''}</div><div class="foot" style="justify-content:space-between"><button class="btn" data-m="end">Skip quiz</button><span class="row">${i ? '<button class="btn" data-m="back">Back</button>' : ''}<button class="btn primary" data-m="next">${last ? 'Finish setup' : 'Next'}</button></span></div></div>`;
  const read = () => { st.f.forEach(f => { Q[f[0]] = $('#q_' + f[0]).value; }); if (last) Q.prev = $('#q_prev').checked; };
  const next = () => { read(); if (last) { applyQuiz(); closeOverlay(); render(); toast('All set, ' + firstName() + '. Your workspace is ready.'); } else quiz(i + 1); };
  o.onclick = e => { const m = e.target.dataset.m; if (m === 'next') next(); else if (m === 'back') { read(); quiz(i - 1); } else if (m === 'end') { closeOverlay(); render(); toast('Quiz skipped. You can add data anytime.'); } };
  document.removeEventListener('keydown', modalKey); modalKey = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') next(); }; document.addEventListener('keydown', modalKey);
  $('input', o).focus();
}
function applyQuiz() {
  const n = id => Math.max(0, +Q[id] || 0), day = id => Math.min(28, Math.max(1, Math.round(+Q[id]) || 1)), months = Q.prev ? [-1, 0] : [0];
  const add = (m, d, type, cat, note, amt) => { const dt = new Date(now.getFullYear(), now.getMonth() + m, d); if (amt > 0 && dt <= now) S.tx.push({ id: uid(), date: ymd(dt), type, cat, note, amt, acct: 'chk' }); };
  months.forEach(m => {
    add(m, day('salD'), 'income', 'Salary', 'Monthly salary', n('sal')); add(m, day('rentD'), 'expense', 'Housing', 'Rent', n('rent'));
    add(m, 12, 'expense', 'Utilities', 'Internet and phone', n('net')); add(m, 16, 'expense', 'Utilities', 'Utilities', n('util')); add(m, 18, 'expense', 'Subscriptions', 'Subscriptions', n('subs'));
  });
  [['Rent', n('rent'), day('rentD')], ['Internet and phone', n('net'), 12], ['Utilities', n('util'), 16], ['Subscriptions', n('subs'), 18]].forEach(([nm, a, d]) => { if (a > 0) S.recur.push({ id: uid(), n: nm, a, d }); });
  const bud = (cat, v) => { if (v > 0 && !S.budgets.some(b => b.cat === cat)) S.budgets.push({ id: uid(), cat, limit: Math.round(v / 10) * 10 || Math.round(v) }); };
  bud('Housing', n('rent')); bud('Utilities', (n('net') + n('util')) * 1.15); bud('Subscriptions', n('subs') * 1.1); bud('Food', n('food')); bud('Transport', n('trans')); bud('Entertainment', n('fun'));
  if (Q.gname && n('gt') > 0) S.goals.push({ id: uid(), name: Q.gname.trim(), target: n('gt'), saved: 0 });
  const fixed = n('rent') + n('net') + n('util') + n('subs'), living = n('food') + n('trans') + n('fun');
  if (n('sal') > 0) S.profile.rate = Math.max(5, Math.min(50, Math.round((n('sal') - fixed - living) / n('sal') * 100)));
  Q = { prev: true }; save();
}

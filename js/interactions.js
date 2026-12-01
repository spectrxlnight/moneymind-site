/* ================= MoneyMind 2.0 — structure & motion ================= */
(function () {
  'use strict';
  const SEL = '#view .head, #view .card, #view .wallet, #view .filters, #view .hero, #view .hero-chart, #view .stat';
  let io = null;

  /* odometer: every changed digit spins through the digits in between, rightmost first, with a springy settle */
  setRollingNumber = function (el, str, fast) {
    const prev = el.dataset.rollingValue; if (prev === str && el.hasChildNodes()) return;
    const old = prev == null ? '' : prev, n = str.length;
    el.dataset.rollingValue = str; el.setAttribute('aria-label', str); el.textContent = '';
    const run = animOK() && old !== '', num = s => parseFloat(s.replace(/[^0-9.]/g, '')) || 0, goUp = num(str) >= num(old);
    if (run && fast && el.id === 'nwVal') { el.dataset.dir = goUp ? 'up' : 'down'; clearTimeout(el._t); el._t = setTimeout(() => delete el.dataset.dir, 450); }
    [...str].forEach((ch, i) => {
      if (!/\d/.test(ch)) { const s = document.createElement('span'); s.textContent = ch; el.append(s); return; }
      const slot = document.createElement('span'); slot.className = 'digit-slot';
      const j = i - (n - old.length), o = j < 0 ? '' : old[j];
      const settle = () => { slot.classList.remove('spinning'); slot.innerHTML = ''; const v = document.createElement('span'); v.className = 'digit-val'; v.textContent = ch; slot.append(v); };
      if (!run || !/\d/.test(o) || o === ch) { settle(); el.append(slot); return; }
      const from = +o, to = +ch, pos = n - 1 - i, laps = fast ? (pos < 2 ? 2 : pos < 4 ? 1 : 0) : (pos < 2 ? 2 : pos < 5 ? 1 : 0);
      const steps = (goUp ? (to - from + 10) % 10 : (from - to + 10) % 10) + laps * 10;
      const seq = Array.from({ length: steps + 1 }, (_, k) => goUp ? (from + k) % 10 : (from - k + 10) % 10); if (!goUp) seq.reverse();
      const reel = document.createElement('span'); reel.className = 'reel'; reel.innerHTML = seq.map(d => `<span>${d}</span>`).join('');
      slot.classList.add('spinning'); slot.append(reel); el.append(slot);
      const E = steps * 1.15, A = goUp ? 0 : -E, B = goUp ? -E : 0, DUR = Math.min(fast ? 320 + steps * 14 : 900 + steps * 28, 2200), delay = pos * (fast ? 14 : 45);
      reel.style.transition = 'none'; reel.style.transform = `translateY(${A}em)`;
      let done = false; const end = () => { if (done) return; done = true; settle(); };
      reel.addEventListener('transitionend', end, { once: true }); setTimeout(end, DUR + delay + 80);
      requestAnimationFrame(() => requestAnimationFrame(() => { reel.style.transition = `transform ${DUR}ms cubic-bezier(.16,.95,.3,1.04) ${delay}ms`; reel.style.transform = `translateY(${B}em)`; }));
    });
  };

  /* scroll reveal */
  function initReveal() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window) || !animOK()) return;
    io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach((e, i) => {
        const el = e.target, d = Math.min(i, 7) * 42; io.unobserve(el);
        el.style.setProperty('--rd', d + 'ms'); requestAnimationFrame(() => el.classList.add('in'));
        setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--rd'); }, 650 + d);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll(SEL).forEach(el => { el.classList.add('rv'); io.observe(el); });
  }
  const baseRender = render;
  render = function () {
    const reveal = enter;
    baseRender.apply(this, arguments);
    if (reveal) initReveal();
    else if (io) { io.disconnect(); io = null; }
    decorate(); place(); updBell();
  };

  /* minimal dashboard: one flat column, sections instead of cards */
  const oldAfter = V.dashboard.after;
  V.dashboard = () => {
    const p = S.profile, h = now.getHours(), g = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const pm = mk(addM(-1)), inc = monthSum(CUR_M, 'income'), exp = monthSum(CUR_M, 'expense'), pi = monthSum(pm, 'income'), pe = monthSum(pm, 'expense');
    const rate = inc ? (inc - exp) / inc * 100 : 0;
    const stat = (l, k, v, tr, inv) => `<div class="stat"><span class="lbl">${l}</span><span class="val">${roll(k, v, 0)}</span><span>${pill(inv ? -tr : tr)} <span class="lbl">vs last month</span></span></div>`;
    const recent = [...S.tx].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
    const bud = S.budgets.slice(0, 4).map(b => { const sp = spentCat(b.cat), pc = sp / b.limit * 100, st = status(pc); return `<div class="item hit" data-act="cat" data-id="${b.cat}" tabindex="0" role="button"><div class="row"><span>${b.cat}</span><span class="lbl tn"><span class="sens">${fmt(sp)}</span> / <span class="sens">${fmt(b.limit)}</span></span></div><div class="bar ${st[0]}"><i data-w="${Math.min(pc, 100)}"></i></div></div>`; }).join('');
    const goals = S.goals.map(x => `<div class="item"><div class="row"><span>${esc(x.name)}</span><span class="lbl tn">${Math.round(x.saved / x.target * 100)}%</span></div><div class="bar"><i data-w="${Math.min(x.saved / x.target * 100, 100)}"></i></div></div>`).join('');
    const J = [['s-overview', L('Overview', 'Огляд')], ['s-pulse', L('Pulse', 'Пульс')], ['s-accounts', L('Accounts', 'Рахунки')], ['s-flow', L('Cash flow', 'Рух коштів')], ['s-spending', L('Spending', 'Витрати')], ['s-activity', L('Activity', 'Активність')]];
    return `${head(`${g}, ${esc(firstName())}`, 'Here is where your money stands today.', `<button class="btn" data-act="palette">${tt('Commands')}</button><button class="btn" data-act="privacy">Privacy mode</button>`)}
${quickAdd()}
<div class="jump" id="jump">${J.map(([id, t], i) => `<button type="button" data-j="${id}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
<section class="sec" id="s-overview"><div class="hero"><div><span class="lbl" id="nwLbl">Net worth</span><span class="hero-n num sens" id="nwVal"></span><span id="nwChg"></span></div><div class="chips">${['30', '90', 'all'].map(r => `<button class="chip ${(S.nwr || '90') === r ? 'viol' : ''}" data-act="nwr" data-id="${r}" aria-pressed="${(S.nwr || '90') === r}">${r === 'all' ? 'ALL' : r === '30' ? '1M' : '3M'}</button>`).join('')}</div></div>
<div class="hero-chart"><canvas id="c2"></canvas></div>
<div class="stats">${stat('Monthly income', 'k_in', inc, trend(inc, pi))}${stat('Monthly expenses', 'k_ex', exp, trend(exp, pe), 1)}${stat('Net savings', 'k_sv', inc - exp, trend(inc - exp, pi - pe))}<div class="stat"><span class="lbl">${L('Savings rate', 'Норма заощаджень')}</span><span class="val num">${pct(rate)}</span><span class="lbl">${L('Target', 'Ціль')} ${p.rate}%</span></div></div></section>
${pulse()}
<section class="sec" id="s-accounts">${wallets()}</section>
<section class="sec" id="s-flow"><div class="grid g2"><div class="card detail-teaser"><div class="teaser-icon">↗</div><div><h3>${L('Cash flow & bills', 'Рух коштів і платежі')}</h3><p class="lbl">${L('Recurring payments, monthly burn and emergency-fund forecast.', 'Регулярні платежі, щомісячні витрати та прогноз резерву.')}</p><button class="btn sm" data-act="detail" data-id="finance">${L('Open details', 'Відкрити деталі')} <span aria-hidden="true">↗</span></button></div></div><div class="card detail-teaser"><div class="teaser-icon">◎</div><div><h3>${L('Budgets & savings goals', 'Бюджети та цілі')}</h3><p class="lbl">${S.budgets.length} ${L('budgets', 'бюджетів')} · ${S.goals.length} ${L('goals', 'цілей')} · ${L('progress and limits', 'прогрес і ліміти')}</p><button class="btn sm" data-act="detail" data-id="plans">${L('Open details', 'Відкрити деталі')} <span aria-hidden="true">↗</span></button></div></div></div></section>
<section class="sec" id="s-spending"><div class="grid g2"><div class="card detail-teaser"><div class="teaser-icon">◌</div><div><h3>${L('Spending breakdown', 'Структура витрат')}</h3><p class="lbl">${L('Explore category totals and where your money goes.', 'Подивіться витрати за категоріями та куди йдуть гроші.')}</p><button class="btn sm" data-act="detail" data-id="spending">${L('Explore spending', 'Переглянути витрати')} <span aria-hidden="true">↗</span></button></div></div><div class="card detail-teaser"><div class="teaser-icon">⌁</div><div><h3>${L('Full transaction history', 'Повна історія транзакцій')}</h3><p class="lbl">${S.tx.length} ${L('transactions recorded', 'транзакцій записано')}</p><button class="btn sm" data-act="go" data-id="transactions">${L('View all transactions', 'Усі транзакції')} <span aria-hidden="true">↗</span></button></div></div></div></section>
<section class="sec" id="s-activity"><div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${L('Recent transactions', 'Останні транзакції')}</h3><button class="btn sm" data-act="go" data-id="transactions">${L('View all', 'Усі')}</button></div><div class="scroll-x"><table class="tbl"><tbody>${recent.slice(0,5).map(txRow).join('') || '<tr><td class="empty">No transactions yet. Add your first one with + New transaction.</td></tr>'}</tbody></table></div></div></section>`;
  };
  V.dashboard.after = oldAfter;

  /* jump nav + scroll spy */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-j]'); if (!b) return;
    const s = document.getElementById(b.dataset.j); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const spy = () => {
    const j = document.getElementById('jump'); if (!j) return;
    const secs = [...document.querySelectorAll('#view .sec')]; let cur = secs[0];
    secs.forEach(s => { if (s.getBoundingClientRect().top < 150) cur = s; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 6) cur = secs[secs.length - 1];
    j.querySelectorAll('button').forEach(b => b.classList.toggle('on', !!cur && b.dataset.j === cur.id));
  };

  /* collapsible sidebar rail (desktop) */
  const rb = document.createElement('button');
  rb.className = 'rail-btn'; rb.type = 'button'; rb.textContent = '‹'; rb.setAttribute('aria-label', 'Collapse sidebar'); rb.title = 'Collapse sidebar';
  document.querySelector('.sb-top').append(rb);
  try { if (localStorage.getItem('mm_rail') === '1') document.body.classList.add('rail'); } catch (e) { }
  rb.addEventListener('click', () => { const on = document.body.classList.toggle('rail'); try { localStorage.setItem('mm_rail', on ? '1' : '0'); } catch (e) { } setTimeout(place, 420); });

  /* sliding active-item indicator in the sidebar */
  const sbEl = document.getElementById('sidebar'), ind = document.createElement('i'); ind.className = 'nav-ind'; sbEl.prepend(ind);
  let placed = false;
  function place() {
    const b = document.querySelector('#nav button.on'); if (!b) { ind.style.opacity = 0; return; }
    const s = sbEl.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (!placed) { ind.style.transition = 'none'; }
    Object.assign(ind.style, { top: r.top - s.top + 'px', left: r.left - s.left + 'px', width: r.width + 'px', height: r.height + 'px', opacity: 1 });
    if (!placed) { placed = true; ind.offsetWidth; ind.style.transition = ''; }
  }
  addEventListener('resize', place);

  /* ripple on press */
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest && e.target.closest('.btn,.chip,.icon,.jump button'); if (!t || !animOK()) return;
    const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    t.append(s); setTimeout(() => s.remove(), 750);
  });

  /* page scroll progress */
  const sp = document.createElement('i'); sp.className = 'scroll-prog'; document.body.append(sp);

  /* ---------- sidebar v2: line icons, badges, shortcut hints, budget meter, profile footer ---------- */
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    dashboard: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>',
    transactions: '<path d="M7 7h12M15 3l4 4-4 4M17 17H5M9 13l-4 4 4 4"/>',
    analytics: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    budgets: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/>',
    goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    advisor: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  NAV.forEach(n => { if (n[1] && ICONS[n[0]]) n[2] = ic(ICONS[n[0]]); });
  $$('#mobileNav [data-id]').forEach(button => { $('i', button).innerHTML = ic(ICONS[button.dataset.id]); });
  function decorate() {
    const nav = document.getElementById('nav'); if (!nav) return;
    nav.querySelectorAll('button').forEach(b => { b.title = b.textContent.trim(); });
    const add = (id, html) => { const b = nav.querySelector(`[data-id="${id}"]`); if (b && html) b.insertAdjacentHTML('beforeend', html); };
    const cnt = S.tx.filter(t => t.date.slice(0, 7) === CUR_M).length, hot = S.budgets.filter(b => spentCat(b.cat) / b.limit >= .8).length;
    add('transactions', `<em class="nb" title="${L('Transactions this month', 'Транзакцій за цей місяць')}" aria-label="${L('Transactions this month: ', 'Транзакцій за цей місяць: ')}${cnt}">${cnt > 99 ? '99+' : cnt}</em>`); add('budgets', hot ? `<em class="nb hot">${hot}</em>` : ''); add('advisor', '<em class="nb tag">AI</em>');
    ['dashboard', 'transactions', 'analytics', 'budgets', 'goals', 'advisor'].forEach((id, i) => add(id, `<kbd class="nk">${i + 1}</kbd>`));
    const m = document.getElementById('sbMeter'); if (!m) return;
    const tot = sum(S.budgets.map(b => ({ amt: b.limit }))), sp = sum(S.budgets.map(b => ({ amt: spentCat(b.cat) })));
    if (!tot) { m.innerHTML = `<span class="lbl">${L('No budgets yet', 'Бюджетів ще немає')}</span><span class="sm-link">${L('Set one up →', 'Створити →')}</span>`; return; }
    const p = sp / tot * 100;
    m.innerHTML = `<div class="sm-row"><span class="lbl">${L('Monthly budget', 'Місячний бюджет')}</span><b class="num">${Math.round(p)}%</b></div><div class="bar ${status(p)[0]}"><i data-w="${Math.min(p, 100)}"></i></div><span class="lbl sm-sub"><span class="sens">${fmt(sp)}</span> / <span class="sens">${fmt(tot)}</span></span>`;
    requestAnimationFrame(() => requestAnimationFrame(() => { const i = m.querySelector('i'); if (i) i.style.width = i.dataset.w + '%'; }));
  }

  /* ---------- new features ---------- */
  /* 1. quick add: "coffee 4.5", "uber 12", "+salary 5000" */
  const KW = { Food: /coffee|lunch|dinner|food|grocer|cafe|pizza|bakery|restaurant|кав|обід|вечер|їж|продукт/i, Transport: /taxi|uber|bolt|fuel|gas|metro|bus|ride|таксі|пальне|метро/i, Housing: /rent|mortgage|оренд/i, Entertainment: /cinema|movie|game|concert|netflix|кіно|гра/i, Utilities: /electric|water|internet|phone|комун|світло/i, Health: /pharm|doctor|dentist|gym|аптек|лікар/i, Shopping: /shop|clothes|amazon|shoes|одяг|магазин/i, Subscriptions: /spotify|subscription|youtube|підписк/i };
  const IKW = { Salary: /salary|payroll|зарплат/i, Freelance: /freelance|client|project|фриланс/i, Interest: /interest|відсотк/i, Dividends: /dividend|дивіденд/i };
  function parseQuick(s) {
    const input = s.trim();
    const trailing = input.match(/(?:^|\s)([+-]?\d+(?:[.,]\d{1,2})?)(\+)?$/);
    const leading = trailing ? null : input.match(/^([+-]?\d+(?:[.,]\d{1,2})?)(?=\s)/);
    const amount = trailing || leading;
    if (!amount) return null;
    const amt = Math.round(Math.abs(Number(amount[1].replace(',', '.'))) / RATE[S.set.cur] * 100) / 100;
    if (!Number.isFinite(amt) || amt <= 0) return null;
    const description = trailing ? input.slice(0, trailing.index) : input.slice(leading[0].length);
    let note = description.replace(/^\s*[+-]\s*/, '').trim() || 'Quick add';
    note = note[0].toUpperCase() + note.slice(1);
    let income = input.startsWith('+') || amount[1].startsWith('+') || Boolean(trailing?.[2]);
    let cat;
    for (const [c, re] of Object.entries(IKW)) if (re.test(note)) { cat = c; income = true; break; }
    if (!cat && !income) for (const [c, re] of Object.entries(KW)) if (re.test(note)) { cat = c; break; }
    return { type: income ? 'income' : 'expense', cat: cat || (income ? 'Salary' : 'Shopping'), note, amt };
  }
  function quickAdd() {
    return `<div class="qa"><span class="lbl">＋</span><input id="qa" autocomplete="off" placeholder="${L('Quick add: coffee 4.5 · uber 12 · +salary 5000', 'Швидке додавання: кава 4.5 · uber 12 · +зарплата 5000')}"><button class="btn sm primary" id="qaGo" type="button">${L('Add', 'Додати')}</button></div><div class="qa-hint">${L('Category is detected automatically. Press N for the full form, ? for shortcuts.', 'Категорію визначаємо автоматично. N — повна форма, ? — скорочення.')}</div>`;
  }
  function qaSubmit() {
    const i = document.getElementById('qa'); if (!i) return; const p = parseQuick(i.value);
    if (!p) { toast(L('Type a note and an amount, e.g. coffee 4.5', 'Введіть опис і суму, напр. кава 4.5')); return; }
    const t = { id: uid(), date: ymd(new Date()), acct: 'chk', ...p }; S.tx.push(t); if (typeof flagNew === 'function') flagNew(t.id);
    save(); render();
    if (animOK()) $('.qa')?.classList.add('qa-saved');
    toast(`${fmt(p.type === 'income' ? p.amt : -p.amt, 2, true)} · ${tt(p.cat)}`);
  }
  document.addEventListener('click', e => { if (e.target.closest('#qaGo')) qaSubmit(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'qa' && !e.isComposing && !e.repeat) qaSubmit(); });

  /* 2. pulse: safe-to-spend, month-end projection, top category, no-spend days + 3. heatmap */
  function pulse() {
    const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), dom = now.getDate(), dl = dim - dom + 1;
    const inc = monthSum(CUR_M, 'income'), exp = monthSum(CUR_M, 'expense'), pe = monthSum(mk(addM(-1)), 'expense');
    const bt = sum(S.budgets.map(b => ({ amt: b.limit }))), safe = Math.max(0, (bt || inc) - exp) / dl, proj = exp / dom * dim;
    const top = EXP.map(c => [c, spentCat(c)]).sort((a, b) => b[1] - a[1])[0], days = new Set(inM(CUR_M).filter(t => t.type === 'expense').map(t => t.date)).size;
    const byDay = {}; S.tx.forEach(t => { if (t.type === 'expense') byDay[t.date] = (byDay[t.date] || 0) + t.amt; });
    const W = 30, end = new Date(now.getFullYear(), now.getMonth(), now.getDate()), start = new Date(end); start.setDate(end.getDate() - (end.getDay() + 6) % 7 - (W - 1) * 7);
    const mx = Math.max(1, ...Object.values(byDay)); let cells = '';
    for (let i = 0; i < W * 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); if (d > end) { cells += '<i class="f"></i>'; continue; } const k = ymd(d), v = byDay[k] || 0; cells += `<i style="--l:${v ? (.18 + .82 * Math.min(1, v / mx)).toFixed(2) : 0};--n:${i}" title="${k} · ${fmt(v)}"></i>`; }
    const st = (l, v, x) => `<div class="stat"><span class="lbl">${l}</span><span class="val">${v}</span><span class="lbl">${x}</span></div>`;
    return `<section class="sec" id="s-pulse"><div class="stats">${st(L('Safe to spend today', 'Можна витратити сьогодні'), roll('p_safe', safe), L('based on this month', 'за поточним місяцем'))}${st(L('Projected month-end spend', 'Прогноз витрат на кінець місяця'), roll('p_proj', proj), pe ? pill(-trend(proj, pe)) + ' <span class="lbl">vs last month</span>' : '')}${st(L('Top category', 'Топ-категорія'), top && top[1] > 0 ? catBadge(top[0]) : '—', top && top[1] > 0 ? `<span class="sens">${fmt(top[1])}</span>` : '')}${st(L('No-spend days', 'Дні без витрат'), `<span class="num">${Math.max(0, dom - days)}</span>`, L('of ', 'з ') + dom)}</div>
<div class="card"><h3>${L('Spending heatmap', 'Карта витрат')}</h3><div class="scroll-x"><div class="heat">${cells}</div></div><div class="heat-leg"><span>${L('Less', 'Менше')}</span><i style="--l:0"></i><i style="--l:.3"></i><i style="--l:.6"></i><i style="--l:1"></i><span>${L('More', 'Більше')}</span></div></div></section>`;
  }

  /* 4. bill reminders bell */
  const dueList = () => { const td = new Date(now.getFullYear(), now.getMonth(), now.getDate()); return recur().map(r => { let d = new Date(now.getFullYear(), now.getMonth(), r.d); if (d < td) d = new Date(now.getFullYear(), now.getMonth() + 1, r.d); return { ...r, due: Math.round((d - td) / 864e5) }; }).sort((a, b) => a.due - b.due); };
  const bell = document.createElement('button'); bell.className = 'icon'; bell.id = 'bell'; bell.type = 'button'; bell.title = L('Upcoming bill reminders', 'Нагадування про платежі'); bell.setAttribute('aria-label', L('Upcoming bill reminders', 'Нагадування про платежі')); bell.innerHTML = `<svg class="bell-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><span class="bell-n" aria-live="polite" aria-atomic="true"></span>`;
  document.querySelector('.tb-r').prepend(bell);
  function updBell() { const n = dueList().filter(r => r.due <= 3).length, b = bell.querySelector('.bell-n'); b.textContent = n; b.classList.toggle('on', n > 0); }
  bell.addEventListener('click', () => {
    const rows = dueList();
    modal({ title: L('Upcoming bills', 'Найближчі платежі'), ok: L('Done', 'Готово'), onOk() { }, body: rows.length ? rows.map(r => `<div class="row item" style="justify-content:space-between"><span>${esc(r.n)}<br><small class="lbl">${fmt(r.a, 2)}</small></span><span class="pill ${r.due <= 3 ? 'warn' : 'info'}">${r.due === 0 ? L('Due today', 'Сьогодні') : L('In ' + r.due + ' days', 'Через ' + r.due + ' дн.')}</span></div>`).join('') : `<div class="empty">${L('No recurring bills yet.', 'Регулярних платежів ще немає.')}</div>` });
  });

  /* 5. keyboard shortcuts */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat) return; const t = e.target;
    if (/INPUT|SELECT|TEXTAREA/.test(t.tagName) || t.isContentEditable || !document.getElementById('overlay').hidden) return;
    const act = a => { const b = document.querySelector(`[data-act="${a}"]`); if (b) b.click(); }, nav = id => { const b = document.querySelector(`#nav [data-id="${id}"]`); if (b) b.click(); };
    const map = { n: () => act('newTx'), p: () => act('privacy'), t: () => act('theme'), '[': () => rb.click(), '/': () => { e.preventDefault(); act('palette'); }, 1: () => nav('dashboard'), 2: () => nav('transactions'), 3: () => nav('analytics'), 4: () => nav('budgets'), 5: () => nav('goals'), 6: () => nav('advisor'),
      '?': () => toast(L('N new · P privacy · T theme · [ sidebar · 1–6 pages · / commands', 'N нова · P приватність · T тема · [ панель · 1–6 сторінки · / команди')) };
    const f = map[e.key.toLowerCase()]; if (f) f();
  });

  /* back to top */
  const btn = document.getElementById('toTop');
  let ticking = false;
  const update = () => { ticking = false; btn.classList.toggle('show', scrollY > 300); spy(); const mx = document.documentElement.scrollHeight - innerHeight; sp.style.transform = `scaleX(${mx > 0 ? Math.min(1, scrollY / mx) : 0})`; };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  enter = true; render(); update();
})();

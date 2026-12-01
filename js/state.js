'use strict';
/* ---------- helpers & state ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const RATE = { USD: 1, EUR: .92, UAH: 41, GBP: .79 }, SYM = { USD: '$', EUR: '€', UAH: '₴', GBP: '£' };
const INC = ['Salary', 'Freelance', 'Interest', 'Dividends'], EXP = ['Housing', 'Food', 'Transport', 'Entertainment', 'Utilities', 'Health', 'Shopping', 'Subscriptions'];
const CCOL = { Housing: '#ef4444', Food: '#34d399', Transport: '#60a5fa', Entertainment: '#fb7185', Utilities: '#fbbf24', Health: '#2dd4bf', Shopping: '#f472b6', Subscriptions: '#f97316' };
Object.assign(CCOL, { Salary: '#00e676', Freelance: '#2dd4bf', Interest: '#60a5fa', Dividends: '#a78bfa' });
const ACCTS = [{ id: 'chk', name: 'Main Checking' }, { id: 'sav', name: 'High-Yield Savings' }, { id: 'inv', name: 'Investment Vault' }];
const DEMO_RECUR = [{ n: 'Rent', a: 1450, d: 1 }, { n: 'Gym membership', a: 45, d: 5 }, { n: 'Fiber internet', a: 59, d: 12 }, { n: 'Cloud storage', a: 12.99, d: 18 }, { n: 'Streaming bundle', a: 17.99, d: 22 }];
const NAV = [['dashboard', 'Dashboard', '▦'], ['transactions', 'Transactions', '⇄'], ['analytics', 'Analytics', '◭'], ['budgets', 'Budgets', '◔'], ['goals', 'Savings Goals', '◎'], ['Intelligence'], ['advisor', 'AI Advisor', '✦'], ['Account'], ['profile', 'Profile', '☺'], ['settings', 'Settings', '⚙']];
const recur = () => S.recur || [];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const now = new Date(), mk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const addM = (n) => new Date(now.getFullYear(), now.getMonth() + n, 1);
const CUR_M = mk(now);
const defaultTxFilters = () => ({ q: '', type: '', cat: '', acct: '', range: '', sort: 'new' });
let S, view = 'dashboard', enter = true, entering = false, ringCache = {}, charts = {}, rollCache = {}, F = defaultTxFilters(), mem = null;

function demo() {
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const tx = [], add = (m, day, t, cat, note, amt, acct) => {
    const d = new Date(now.getFullYear(), now.getMonth() + m, day); if (d > now) return;
    tx.push({ id: uid(), date: ymd(d), type: t, cat, note, amt: Math.round(amt * 100) / 100, acct });
  };
  for (let m = -3; m <= 0; m++) {
    add(m, 1, 'income', 'Salary', 'Acme Corp payroll', 5800, 'chk'); add(m, 1, 'expense', 'Housing', 'Rent', 1450, 'chk');
    if (m !== -2) add(m, 14, 'income', 'Freelance', 'Design contract', 600 + rnd() * 900, 'chk');
    add(m, 9, 'income', 'Interest', 'Savings APY', 62 + rnd() * 10, 'sav'); add(m, 20, 'income', 'Dividends', 'ETF distribution', 120 + rnd() * 80, 'inv');
    add(m, 5, 'expense', 'Subscriptions', 'Gym membership', 45, 'chk'); add(m, 12, 'expense', 'Utilities', 'Fiber internet', 59, 'chk');
    add(m, 18, 'expense', 'Subscriptions', 'Cloud storage', 12.99, 'chk'); add(m, 22, 'expense', 'Subscriptions', 'Streaming bundle', 17.99, 'chk');
    add(m, 16, 'expense', 'Utilities', 'Electricity', 70 + rnd() * 40, 'chk'); add(m, 11, 'expense', 'Health', 'Pharmacy & dental', 30 + rnd() * 90, 'chk');
    for (let i = 0; i < 6; i++) add(m, 2 + i * 4, 'expense', 'Food', ['Grocery run', 'Dinner out', 'Coffee & lunch', 'Farmers market', 'Takeaway', 'Bakery'][i], 28 + rnd() * 85, 'chk');
    for (let i = 0; i < 3; i++) add(m, 4 + i * 9, 'expense', 'Transport', ['Metro pass', 'Fuel', 'Ride share'][i], 24 + rnd() * 60, 'chk');
    add(m, 8, 'expense', 'Entertainment', 'Concert tickets', 40 + rnd() * 90, 'chk'); add(m, 24, 'expense', 'Entertainment', 'Cinema & games', 20 + rnd() * 50, 'chk');
    add(m, 15, 'expense', 'Shopping', 'Clothing', 60 + rnd() * 160, 'chk'); add(m, 26, 'expense', 'Shopping', 'Home goods', 30 + rnd() * 100, 'chk');
  }
  return {
    tx, budgets: [['Housing', 1500], ['Food', 520], ['Transport', 200], ['Entertainment', 180], ['Utilities', 160], ['Shopping', 260], ['Health', 150]].map(([cat, limit]) => ({ id: uid(), cat, limit })),
    goals: [{ id: uid(), name: 'Emergency fund', target: 20000, saved: 14200 }, { id: uid(), name: 'Japan trip', target: 4500, saved: 1850 }, { id: uid(), name: 'New laptop', target: 2400, saved: 2400 }],
    profile: { name: '', email: '', tier: 'Pro', rate: 25, report: true }, set: { theme: 'dark', cur: 'USD', anim: true, privacy: false, invRate: 7 },
    open: { chk: 3200, sav: 18500, inv: 41800 }, invStart: tx.reduce((m, t) => t.date < m ? t.date : m, ymd(now)), recur: DEMO_RECUR.map(r => ({ ...r, id: uid() })), onboarded: true
  };
}
function blank() { return { tx: [], budgets: [], goals: [], open: {}, invStart: ymd(now), recur: [], onboarded: false, profile: { name: '', email: '', tier: 'Pro', rate: 20, report: true }, set: { theme: 'dark', cur: 'USD', anim: true, privacy: false, invRate: 7 } }; }
function load() { try { const r = localStorage.getItem('mm3b'); if (r) return JSON.parse(r); } catch (e) { } return mem ? JSON.parse(mem) : blank(); }
function save() { const j = JSON.stringify(S); mem = j; try { localStorage.setItem('mm3b', j); return true; } catch (e) { return false; } }

/* ---------- formatting & rolling numbers ---------- */
const fmt = (v, d = 0, sign = false) => { const c = S.set.cur, n = Math.abs(v * RATE[c]); return (v < 0 ? '-' : sign && v > 0 ? '+' : '') + SYM[c] + n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
const pct = v => (isFinite(v) ? v : 0).toFixed(1) + '%';
const animOK = () => S.set.anim && !matchMedia('(prefers-reduced-motion:reduce)').matches;
function setRollingNumber(el, str, fast) {
  const prev = el.dataset.rollingValue;
  if (prev === str && el.hasChildNodes()) return;
  const old = prev == null ? '' : prev;
  el.dataset.rollingValue = str; el.setAttribute('aria-label', str); el.textContent = '';
  const run = animOK() && old !== '';
  [...str].forEach((ch, i) => {
    if (!/\d/.test(ch)) { const s = document.createElement('span'); s.textContent = ch; el.append(s); return; }
    const slot = document.createElement('span'); slot.className = 'digit-slot';
    const o = old[i - (str.length - old.length) < 0 ? -1 : i - (str.length - old.length)] ;
    const finish = () => { slot.innerHTML = ''; const v = document.createElement('span'); v.className = 'digit-val'; v.textContent = ch; slot.append(v); };
    if (!run || !/\d/.test(o || '') || o === ch) { finish(); el.append(slot); return; }
    const up = +ch > +o, reel = document.createElement('span'); reel.className = 'reel';
    reel.innerHTML = `<span>${up ? o : ch}</span><span>${up ? ch : o}</span>`; slot.append(reel); el.append(slot);
    reel.style.transform = up ? 'translateY(0)' : 'translateY(-1.15em)';
    const DUR = fast ? 380 : 1300, delay = (str.length - 1 - i) * (fast ? 16 : 70);
    reel.style.transition = `transform ${DUR}ms cubic-bezier(.3,.6,.2,1) ${delay}ms`;
    let done = false; const end = () => { if (done) return; done = true; finish(); };
    reel.addEventListener('transitionend', end, { once: true }); setTimeout(end, DUR + delay + 60);
    requestAnimationFrame(() => requestAnimationFrame(() => { reel.style.transform = up ? 'translateY(-1.15em)' : 'translateY(0)'; }));
  });
}
const roll = (k, v, d = 0, sign = false) => `<span class="roll sens num" data-k="${k}" data-v="${esc(fmt(v, d, sign))}"></span>`;
function rollAll(root = document) {
  $$('.roll', root).forEach(el => {
    const k = el.dataset.k, v = el.dataset.v, p = rollCache[k];
    el.dataset.rollingValue = p !== undefined && p !== v ? p : (p === v ? '' : v.replace(/\d/g, '0'));
    setRollingNumber(el, v); rollCache[k] = v;
  });
}

/* ---------- data selectors ---------- */
const sum = a => a.reduce((s, t) => s + t.amt, 0), inM = (m) => S.tx.filter(t => t.date.slice(0, 7) === m);
const monthSum = (m, type) => sum(inM(m).filter(t => t.type === type));
/* ---------- investment model: pure compound-interest formulas, no randomness ----------
   Effective annual rate r. A cash flow X made at time t0 is worth  X·(1+r)^((t-t0)/year)  at time t.
   Vault value  V(t) = Opening·(1+r)^(Δt/yr) + Σ ±amount·(1+r)^(Δt/yr)
   Forecast     FV   = P·(1+i)^n + C·((1+i)^n − 1)/i ,   i = (1+r)^(1/12) − 1 ,  n = months   */
const YEAR = 365.25 * 864e5, dayMs = d => new Date(d + 'T00:00').getTime();
const invRate = () => Math.max(0, +(S.set.invRate ?? 7)) / 100;
function invValue(at = Date.now()) {
  const r = invRate(), g = ms => Math.pow(1 + r, Math.max(0, at - ms) / YEAR);
  let v = ((S.open || {}).inv || 0) * g(dayMs(S.invStart || ymd(now)));
  for (const t of S.tx) if (t.acct === 'inv') { const ms = dayMs(t.date); if (ms <= at) v += (t.type === 'income' ? t.amt : -t.amt) * g(ms); }
  return v;
}
const invDaily = () => invValue() * (Math.pow(1 + invRate(), 1 / 365.25) - 1);
function fv(P, C, r, years) { const n = Math.round(years * 12), i = Math.pow(1 + r, 1 / 12) - 1, g = Math.pow(1 + i, n); return i ? P * g + C * (g - 1) / i : P + C * n; }
const accrText = () => L(`▲ +${fmt(invDaily(), 2)} / day · ${(invRate() * 100).toFixed(1)}% APY`, `▲ +${fmt(invDaily(), 2)} / день · ${(invRate() * 100).toFixed(1)}% річних`);
const bal = id => id === 'inv' ? invValue() : ((S.open || {})[id] || 0) + S.tx.filter(t => t.acct === id).reduce((s, t) => s + (t.type === 'income' ? t.amt : -t.amt), 0);
const netWorth = () => ACCTS.reduce((s, a) => s + bal(a.id), 0);
const spentCat = (cat, m = CUR_M) => sum(inM(m).filter(t => t.type === 'expense' && t.cat === cat));
const trend = (cur, prev) => prev ? (cur - prev) / prev * 100 : 0;
const months = n => Array.from({ length: n }, (_, i) => mk(addM(i - n + 1)));
const mLabel = m => new Date(m + '-01T12:00').toLocaleString(LOC(), { month: 'short' });
const catBadge = c => `<span class="badge" style="background:${(CCOL[c] || '#ef4444')}22;color:${CCOL[c] || '#34d399'}">${esc(c)}</span>`;
const acctName = id => (ACCTS.find(a => a.id === id) || {}).name || '';
const pill = (v) => `<span class="pill ${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1)}%</span>`;
const status = p => p >= 100 ? ['over', 'Over limit', 'down'] : p >= 80 ? ['near', 'Near limit', 'warn'] : ['ok', 'On track', 'up'];

/* ---------- UI primitives ---------- */
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('#toasts').append(t); setTimeout(() => { if (!animOK()) return t.remove(); t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600); }
let modalKey, overlayOrigin;
function openOverlay() {
  const o = $('#overlay');
  if (o.hidden) overlayOrigin = document.activeElement;
  o.hidden = false;
  return o;
}
function closeOverlay() {
  const o = $('#overlay'); document.removeEventListener('keydown', modalKey);
  if (!o.hidden && o.firstElementChild && animOK()) { /* fade-out ghost so the real overlay can be reused instantly */
    const g = document.createElement('div'); g.className = 'overlay ghost'; g.inert = true; g.innerHTML = o.innerHTML; g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); document.body.append(g); setTimeout(() => g.remove(), 240);
  }
  o.hidden = true; o.innerHTML = ''; modalHook = null;
  const origin = overlayOrigin; overlayOrigin = null;
  if (origin?.isConnected) origin.focus({ preventScroll: true });
}
let modalHook = null;
function modal({ title, body, ok = 'Save', onOk, danger, wide, cancel = 'Cancel' }) {
  const o = openOverlay(); modalHook = null;
  o.innerHTML = `<div class="modal${wide ? ' wide' : ''}" role="dialog" aria-modal="true"><h2>${title}</h2><div>${body}</div><div class="foot">${cancel ? `<button class="btn" data-m="x">${cancel}</button>` : ''}<button class="btn ${danger ? 'danger' : 'primary'}" data-m="ok">${ok}</button></div></div>`;
  const submit = () => { if (onOk() !== false) closeOverlay(); };
  o.onclick = e => { const cp = e.target.closest('[data-cp]'); if (cp && modalHook) modalHook(cp.dataset.cp); else if (e.target === o || e.target.dataset.m === 'x') closeOverlay(); else if (e.target.dataset.m === 'ok') submit(); else if (e.target.dataset.date) { $('#m_d').value = e.target.dataset.date; $$('[data-date]', o).forEach(c => c.classList.toggle('viol', c === e.target)); } else if (e.target.dataset.fund) { $('#f_amt').value = (+$('#f_amt').value || 0) + +e.target.dataset.fund; } };
  modalKey = e => { if (e.key === 'Escape') closeOverlay(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') submit(); };
  document.addEventListener('keydown', modalKey); const f = $('input,select,textarea', o) || $('[data-m="x"]', o) || $('[data-m="ok"]', o); f?.focus();
}
const confirmBox = (title, text, ok, fn) => modal({ title, body: `<p class="lbl">${text}</p>`, ok, danger: true, onOk: fn });
const opts = (arr, sel) => arr.map(a => `<option value="${esc(a)}" ${a === sel ? 'selected' : ''}>${esc(a)}</option>`).join('');

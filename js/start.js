'use strict';

if (/Mac/i.test(navigator.platform)) $('#searchKey').textContent = '⌘ K';
S = load();
if (S.profile.email === 'alex@moneymind.app') {
  if (S.profile.name === 'Alex Morgan') S.profile.name = '';
  S.profile.email = '';
}
if (!S.onboarded && S.profile.name === 'Guest') S.profile.name = '';
if (!S.lang) S.lang = /^uk/i.test(navigator.language) ? 'uk' : 'en'; S.set = Object.assign({ theme: 'dark', cur: 'USD', anim: true, privacy: false, invRate: 7 }, S.set); S.open = S.open || {}; S.recur = S.recur || []; if (!S.invStart) S.invStart = S.tx.reduce((m, t) => t.date < m ? t.date : m, ymd(now)); save(); startI18n(); applySettings(); render(); if (!S.onboarded) onboard();

/* live accrual: the Investment Vault is a pure function of time, V(t) = Σ X·(1+r)^((t−t0)/yr). Every second we re-evaluate it; numbers only roll when a digit really changes. */
function tick() {
  if (document.hidden || view !== 'dashboard' || !$('#overlay').hidden) return;
  const worth = netWorth();
  setRoll('k_nw', worth, 4, true); setRoll('w_inv', bal('inv'), 4, true);
  const ac = $('#accr'); if (ac) ac.textContent = accrText();
  const c = charts.c2;
  if (!c) return;
  const values = c.data.datasets[0].data, last = values.length - 1;
  if (fmt(values[last], 4) === fmt(worth, 4)) return;
  values[last] = worth;
  c.update('none');
  if (!c.getActiveElements().length && c.$show) c.$show(last, true);
}
setInterval(tick, 1000);

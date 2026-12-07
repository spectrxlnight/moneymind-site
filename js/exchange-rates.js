(() => {
  const endpoint = 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchangenew';
  const key = 'moneymind.nbu-rates.v1';
  const codes = ['USD', 'EUR', 'GBP'];
  const freshness = 30 * 60 * 1000;
  const kyivCalendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' });
  const calendarDate = () => kyivCalendar.format(new Date());
  const displayDate = date => date.split('-').reverse().join('.');
  const overlay = document.querySelector('#overlay');
  let applied = null;
  let pending = null;
  let inFlight = false;
  let lastAttempt = 0;

  function valid(snapshot) {
    return snapshot && /^\d{4}-\d{2}-\d{2}$/.test(snapshot.date)
      && snapshot.date <= calendarDate() && Number.isFinite(snapshot.fetched)
      && codes.every(code => Number.isFinite(snapshot.rates?.[code]) && snapshot.rates[code] > 0);
  }

  function showSource() {
    const status = document.querySelector('#nbuRateStatus');
    if (!status) return;
    if (!applied) {
      status.textContent = L('Using built-in rates until an NBU quote is available.', 'Використовуються довідкові курси, поки курс НБУ недоступний.');
      return;
    }
    const date = displayDate(applied.date);
    const amount = new Intl.NumberFormat(LOC(), { maximumFractionDigits: 4 }).format(applied.rates.USD);
    status.textContent = applied.date === calendarDate()
      ? L(`NBU official rate · ${date} · 1 USD = ${amount} UAH`, `Курс НБУ · ${date} · 1 USD = ${amount} грн`)
      : L(`Last saved NBU rate · ${date} · 1 USD = ${amount} UAH`, `Останній збережений курс НБУ · ${date} · 1 USD = ${amount} грн`);
  }

  function applyPending() {
    if (!pending || !overlay.hidden || document.activeElement?.matches('input,select,textarea,[contenteditable="true"]')) return;
    const snapshot = pending;
    pending = null;
    const changed = S.set.cur !== 'USD' && (!applied || codes.some(code => applied.rates[code] !== snapshot.rates[code]));
    const { USD, EUR, GBP } = snapshot.rates;
    Object.assign(RATE, { USD: 1, UAH: USD, EUR: USD / EUR, GBP: USD / GBP });
    applied = snapshot;
    if (changed) render();
    showSource();
  }

  async function refresh() {
    showSource();
    const now = Date.now();
    const date = calendarDate();
    if (inFlight || now - lastAttempt < 60000 || (applied?.date === date && now - applied.fetched < freshness)) return;
    inFlight = true;
    lastAttempt = now;
    try {
      const response = await fetch(`${endpoint}?date=${date.replaceAll('-', '')}&json`, { signal: AbortSignal.timeout(7000) });
      if (!response.ok) return;
      const entries = await response.json();
      const rates = {};
      for (const code of codes) {
        const quote = entries.find(item => item.cc === code && item.exchangedate === displayDate(date));
        if (quote) rates[code] = quote.rate;
      }
      const snapshot = { date, fetched: Date.now(), rates };
      if (!valid(snapshot)) return;
      try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Offline cache is optional. */ }
      pending = snapshot;
      applyPending();
    } catch { /* Continue with the last available rates. */ }
    finally { inFlight = false; }
  }

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (valid(saved)) pending = saved;
  } catch { /* An invalid cache can be replaced by the next request. */ }
  new MutationObserver(applyPending).observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('focusout', () => setTimeout(applyPending, 0));
  addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(refresh, freshness);
  window.showNbuRateSource = showSource;
  applyPending();
  refresh();
})();

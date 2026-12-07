'use strict';

function filtered() {
  const query = F.q.trim().toLowerCase();
  const today = ymd(now);
  const cutoff = F.range === 'month' ? today.slice(0, 8) + '01'
    : F.range ? ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - Number(F.range) + 1)) : '';
  let l = S.tx.filter(t => (!F.type || t.type === F.type) && (!F.cat || t.cat === F.cat) && (!F.acct || t.acct === F.acct) && (!query || [t.note, t.cat, tt(t.note), tt(t.cat)].some(value => value.toLowerCase().includes(query))) && (!cutoff || (t.date >= cutoff && t.date <= today)));
  const s = { new: (a, b) => b.date.localeCompare(a.date), old: (a, b) => a.date.localeCompare(b.date), hi: (a, b) => b.amt - a.amt, lo: (a, b) => a.amt - b.amt }[F.sort]; return l.sort(s);
}
function txList() {
  const l = filtered(), i = sum(l.filter(t => t.type === 'income')), o = sum(l.filter(t => t.type === 'expense'));
  for (const [id, type] of [['txMonthExpense', 'expense'], ['txMonthIncome', 'income']]) {
    const button = $('#' + id);
    const active = F.range === 'month' && F.type === type;
    button.classList.toggle('viol', active);
    button.setAttribute('aria-pressed', String(active));
  }
  $('#txReset').disabled = !Object.entries(defaultTxFilters()).some(([key, value]) => F[key] !== value);
  $('#txCsv').disabled = !l.length;
  $('#txSum').innerHTML = `<span><span class="lbl">Showing</span> <b class="num">${l.length}</b> <span class="lbl">/ ${S.tx.length}</span></span><span><span class="lbl">Inflow</span> <b class="num t-in sens">${fmt(i, 2)}</b></span><span><span class="lbl">Outflow</span> <b class="num t-out sens">${fmt(o, 2)}</b></span>`;
  $('#txList').innerHTML = l.length ? `<table class="tbl" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader">Date</th><th role="columnheader">Note</th><th role="columnheader">Category</th><th role="columnheader">Account</th><th role="columnheader" class="r">Amount</th><th role="columnheader"></th></tr></thead><tbody role="rowgroup">${l.map(t => txRow(t).replace('<tr', '<tr role="row"').replaceAll('<td', '<td role="cell"').replace('</tr>', `<td class="r" role="cell" style="white-space:nowrap"><button class="btn sm" data-act="editTx" data-id="${t.id}">Edit</button> <button class="btn sm danger" data-act="delTx" data-id="${t.id}">Delete</button></td></tr>`)).join('')}</tbody></table>` : '<div class="empty">No transactions match these filters.</div>';
}
/* Transaction CSV import and export */
const TX_CSV_COLUMNS = ['date', 'type', 'category', 'note', 'amount_usd', 'account'];

function exportTransactions(transactions, name) {
  const cell = value => '"' + String(value).replace(/"/g, '""') + '"';
  const rows = transactions.map(t => {
    const guarded = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(t.note);
    const note = guarded ? "'" + t.note : t.note;
    return [t.date, t.type, t.cat, note, t.amt, acctName(t.acct), Number(guarded)].map(cell).join(',');
  });
  download(name, [TX_CSV_COLUMNS.join(',') + ',note_escaped', ...rows].join('\r\n'), 'text/csv;charset=utf-8');
}

function csvRows(raw) {
  const text = raw.replace(/^\uFEFF/, '').trimStart();
  const separator = /^[^\r\n]*;/.test(text) ? ';' : ',';
  const result = [];
  let row = [], value = '', quoted = false, closed = false;
  function field() { row.push(value); value = ''; closed = false; }
  function record() {
    field();
    if (row.some(cell => cell.trim() !== '')) result.push(row);
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === separator) {
      field();
    } else if (char === '\r' || char === '\n') {
      record();
      if (char === '\r' && text[i + 1] === '\n') i++;
    } else if (!closed && char === '"' && !value) {
      quoted = true;
    } else if (closed || char === '"') {
      throw new SyntaxError(L('A quoted CSV field is malformed.', 'Некоректне поле CSV у лапках.'));
    } else {
      value += char;
    }
  }
  if (quoted) throw new SyntaxError(L('A quoted CSV field is not closed.', 'У полі CSV не закрито лапки.'));
  record();
  return result;
}

function readTransactionsCSV(text) {
  const [headers = [], ...records] = csvRows(text);
  const columns = headers.map(cell => cell.trim().toLowerCase());
  const indices = TX_CSV_COLUMNS.map(header => columns.indexOf(header));
  const escapeColumn = columns.indexOf('note_escaped');
  if (indices.includes(-1) || new Set(columns).size !== columns.length) {
    throw new SyntaxError(L('The CSV headers do not match the MoneyMind format.', 'Заголовки CSV не відповідають формату MoneyMind.'));
  }
  const valid = [], invalid = [];
  const today = ymd(new Date());
  const accounts = new Map(ACCTS.flatMap(a => [[a.id, a.id], [a.name.toLowerCase(), a.id], [trs(a.name).toLowerCase(), a.id]]));
  const categories = new Map([...INC, ...EXP].flatMap(c => [[c.toLowerCase(), c], [trs(c).toLowerCase(), c]]));
  records.forEach((record, i) => {
    const row = i + 1;
    if (record.length !== columns.length) {
      invalid.push({ row, reason: L('Wrong number of columns', 'Неправильна кількість стовпців') });
      return;
    }
    const [date, typeCell, catCell, , amount, account] = indices.map(index => record[index].trim());
    const rawNote = record[indices[3]];
    const note = record[escapeColumn] === '1' && rawNote.startsWith("'") ? rawNote.slice(1) : rawNote;
    const dateObject = new Date(date + 'T12:00:00');
    const type = typeCell.toLowerCase();
    const cat = categories.get(catCell.toLowerCase());
    const acct = accounts.get(account.toLowerCase());
    const amt = Number(amount.replace(',', '.'));
    const allowed = type === 'income' ? INC : type === 'expense' ? EXP : [];
    let reason = '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || ymd(dateObject) !== date || date > today) {
      reason = L('Invalid or future date', 'Некоректна або майбутня дата');
    } else if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(amount) || !Number.isFinite(amt) || amt <= 0 || amt > Number.MAX_SAFE_INTEGER / 100) {
      reason = L('Enter a positive USD amount', 'Вкажіть додатну суму в USD');
    } else if (!allowed.includes(cat)) {
      reason = L('Type and category do not match', 'Тип і категорія не збігаються');
    } else if (!acct) {
      reason = L('Unknown account', 'Невідомий рахунок');
    }
    if (reason) invalid.push({ row, reason });
    else valid.push({ date, type, cat, note: note.trim() ? note : cat, amt, acct });
  });
  return { valid, invalid };
}

function planTransactionImport(parsed, existing) {
  // Compare occurrences so genuine repeated payments within a file are preserved.
  const key = t => JSON.stringify([t.date, t.type, t.cat, t.acct, t.amt, t.note.trim()]);
  const counts = new Map();
  for (const t of existing) {
    const fingerprint = key(t);
    counts.set(fingerprint, (counts.get(fingerprint) || 0) + 1);
  }
  const rows = [];
  let duplicates = 0;
  for (const t of parsed.valid) {
    const fingerprint = key(t);
    const remaining = counts.get(fingerprint) || 0;
    if (remaining) { counts.set(fingerprint, remaining - 1); duplicates++; }
    else rows.push(t);
  }
  return { rows, duplicates, invalid: parsed.invalid };
}

function importTransactionsModal() {
  let parsed = null, preview = null;
  const title = L('Import transactions', 'Імпорт транзакцій');
  modal({
    title, wide: true, ok: L('Import', 'Імпортувати'),
    body: `<div class="tx-import">
      <label for="csvFile">${L('Choose a CSV file', 'Виберіть CSV-файл')}</label>
      <input class="fld" id="csvFile" type="file" accept=".csv,text/csv" aria-describedby="csvHelp">
      <p class="lbl" id="csvHelp">${L('Use the MoneyMind export format. Dates use YYYY-MM-DD and amounts are in USD.', 'Використовуйте формат експорту MoneyMind. Дати мають формат РРРР-ММ-ДД, суми вказуються в USD.')}</p>
      <button class="btn sm" type="button" data-act="csvTemplate">${L('Download CSV template', 'Завантажити шаблон CSV')}</button>
      <div id="csvPreview" aria-live="polite"></div>
    </div>`,
    onOk() {
      if (!preview?.rows.length) return false;
      const fresh = planTransactionImport(parsed, S.tx);
      if (fresh.rows.length !== preview.rows.length || fresh.rows.some((row, index) => row !== preview.rows[index])) {
        showPreview(fresh);
        return false;
      }
      S.tx = S.tx.concat(fresh.rows.map(t => ({ id: uid(), ...t })));
      const saved = save(); render();
      if (!saved) return void toast(L('Imported for this tab. Browser storage is unavailable.', 'Імпортовано для цієї вкладки. Сховище браузера недоступне.'));
      toast(L(`Imported transactions: ${fresh.rows.length}`, `Імпортовано транзакцій: ${fresh.rows.length}`));
    }
  });
  const input = $('#csvFile'), output = $('#csvPreview'), submit = $('[data-m="ok"]', $('#overlay'));
  submit.disabled = true;

  function showPreview(plan) {
    preview = plan;
    submit.disabled = !plan.rows.length;
    const summary = `<div class="tx-import-summary">
      <span><b>${plan.rows.length}</b> ${L('ready', 'до імпорту')}</span>
      <span><b>${plan.duplicates}</b> ${L('already recorded', 'уже є в журналі')}</span>
      <span><b>${plan.invalid.length}</b> ${L('invalid', 'некоректні')}</span>
    </div>`;
    const sample = plan.rows.length ? `<div class="scroll-x tx-import-list"><table class="tbl">
      <thead><tr><th>Date</th><th>Note</th><th>Category</th><th>Account</th><th class="r">Amount</th></tr></thead>
      <tbody>${plan.rows.slice(0, 6).map(txRow).join('')}</tbody>
    </table></div>` : '';
    const more = plan.rows.length > 6 ? `<p class="lbl">${L('Preview shows the first 6 transactions.', 'У перегляді показано перші 6 транзакцій.')}</p>` : '';
    const errors = plan.invalid.length ? `<ul class="tx-import-errors">${plan.invalid.slice(0, 4).map(e => `<li>${L('Record', 'Запис')} ${e.row}: ${esc(e.reason)}</li>`).join('')}</ul>` : '';
    output.innerHTML = summary + sample + more + errors;
  }

  input.onchange = async () => {
    const file = input.files[0];
    parsed = preview = null;
    submit.disabled = true;
    output.textContent = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      output.textContent = L('Choose a CSV file smaller than 2 MB.', 'Виберіть CSV-файл розміром до 2 МБ.');
      return;
    }
    output.textContent = L('Reading the CSV file…', 'Читаємо CSV-файл…');
    try {
      const text = await file.text();
      if (!input.isConnected || input.files[0] !== file) return;
      parsed = readTransactionsCSV(text);
      showPreview(planTransactionImport(parsed, S.tx));
    } catch (error) {
      if (input.isConnected && input.files[0] === file) {
        output.textContent = error instanceof SyntaxError ? error.message : L('Could not read this file.', 'Не вдалося прочитати файл.');
      }
    }
  };
}


function txModal(id, preset, draft) {
  const t = S.tx.find(x => x.id === id) || draft || { type: 'expense', cat: preset || 'Food', note: '', amt: '', date: ymd(now), acct: F.acct || 'chk' };
  modal({
    title: id ? 'Edit transaction' : 'New transaction', ok: id ? 'Save changes' : 'Add transaction',
    body: `<div class="form"><div class="fr"><label>Type<select class="fld" id="m_t"><option value="expense" ${t.type === 'expense' ? 'selected' : ''}>Expense</option><option value="income" ${t.type === 'income' ? 'selected' : ''}>Income</option></select></label><label>Category<select class="fld" id="m_c"></select></label></div><label>Note<input class="fld" id="m_n" value="${esc(t.note)}" placeholder="e.g. Grocery run"></label><div class="fr"><label>Amount (USD)<input class="fld" id="m_a" type="number" inputmode="decimal" min="0.01" step="0.01" value="${t.amt}"></label><label>Date<input class="fld" id="m_d" type="date" max="${ymd(new Date())}" value="${t.date}"></label></div><div class="chips">${[['Today', 0, 0], ['Yesterday', 0, 1], ['Last month', 1, 0], ['2 months ago', 2, 0]].map(([l, mo, dd]) => { const y = new Date(now.getFullYear(), now.getMonth() - mo + 1, 0).getDate(), d = new Date(now.getFullYear(), now.getMonth() - mo, Math.min(now.getDate(), y) - dd); return `<button type="button" class="chip" data-date="${ymd(d)}">${l}</button>`; }).join('')}</div><label>Account<select class="fld" id="m_ac">${ACCTS.map(a => `<option value="${a.id}" ${a.id === t.acct ? 'selected' : ''}>${a.name}</option>`).join('')}</select></label></div>`,
    onOk() {
      const n = { type: $('#m_t').value, cat: $('#m_c').value, note: $('#m_n').value.trim() || $('#m_c').value, amt: +$('#m_a').value, date: $('#m_d').value, acct: $('#m_ac').value };
      if (!(n.amt > 0) || !n.date) { toast('Enter an amount above 0 and a date.'); return false; }
      if (!$('#m_a').reportValidity() || !$('#m_d').reportValidity()) return false;
      let nid = id; if (id) Object.assign(t, n); else { nid = uid(); S.tx.push({ id: nid, ...n }); } flagNew(nid); save(); render(); requestAnimationFrame(() => { const r = $('.tx-new'); if (r) r.scrollIntoView({ block: 'nearest', behavior: animOK() ? 'smooth' : 'auto' }); }); toast(id ? 'Transaction saved' : (n.type === 'income' ? '+' : '-') + fmt(n.amt, 2).replace('-', '') + ' added · net worth ' + fmt(netWorth()));
    }
  });
  const fill = () => { $('#m_c').innerHTML = opts($('#m_t').value === 'income' ? INC : EXP, t.cat); }; fill(); $('#m_t').onchange = fill;
}

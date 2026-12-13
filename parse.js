/* Kwarta: on-device text and receipt parsing (English + Bisaya). No network. */
(function (root) {
  const CATS = [
    ['Food', 'need', ['pagkaon', 'kaon', 'food', 'lunch', 'dinner', 'breakfast', 'pamahaw', 'paniudto', 'panihapon', 'snack', 'snacks', 'merienda', 'meryenda', 'jollibee', 'mcdo', 'mcdonalds', 'kfc', 'chowking', 'mang inasal', 'grocery', 'groceries', 'bugas', 'rice', 'kape', 'coffee', 'starbucks', 'milk tea', 'milktea', 'resto', 'restaurant', 'ulam', 'isda', 'karne', 'gulay', 'tinapay', 'bread', 'pan', 'puregold', 'gaisano', 'supermarket', 'grocer', 'bakery', 'pizza', 'burger', 'foodpanda', 'grabfood']],
    ['Transport', 'need', ['grab', 'jeep', 'jeepney', 'taxi', 'bus', 'tricycle', 'trike', 'habal', 'habal-habal', 'angkas', 'joyride', 'fare', 'plete', 'pamasahe', 'gas', 'gasolina', 'fuel', 'diesel', 'petron', 'shell', 'caltex', 'parking', 'toll', 'ferry', 'barko', 'flight', 'eroplano', 'lrt', 'mrt']],
    ['Bills', 'need', ['meralco', 'kuryente', 'electric', 'electricity', 'tubig', 'water', 'bill', 'bills', 'veco', 'davao light', 'insurance', 'philhealth', 'pag-ibig', 'pagibig', 'sss']],
    ['Rent', 'need', ['abang', 'rent', 'renta', 'upa', 'boarding', 'condo', 'apartment', 'dorm']],
    ['Load/Internet', 'need', ['load', 'internet', 'wifi', 'pldt', 'globe', 'smart', 'converge', 'dito', 'tnt', 'data', 'gomo', 'sky fiber']],
    ['Family', 'need', ['mama', 'mom', 'nanay', 'inahan', 'papa', 'tatay', 'family', 'pamilya', 'padala', 'pamangkin', 'niece', 'nieces', 'tuition', 'school', 'eskwela', 'igsoon', 'sister', 'brother', 'manghod', 'allowance']],
    ['Health', 'need', ['tambal', 'medicine', 'doctor', 'hospital', 'check-up', 'checkup', 'pharmacy', 'botika', 'mercury drug', 'watsons', 'rose pharmacy', 'vitamins', 'dentist', 'clinic', 'laboratory']],
    ['Shopping', 'want', ['shopping', 'lazada', 'shopee', 'tiktok shop', 'clothes', 'sinina', 'shoes', 'sapatos', 'gadget', 'mall', 'uniqlo', 'bag', 'skincare', 'facial']],
    ['Subscriptions', 'want', ['subscription', 'subscriptions', 'subscribe', 'netflix', 'spotify', 'youtube premium', 'yt premium', 'disney', 'disney+', 'hbo', 'hbo max', 'viu', 'prime video', 'apple music', 'icloud', 'google one', 'chatgpt', 'claude', 'canva', 'adobe', 'capcut', 'gym', 'membership']],
    ['Fun', 'want', ['sine', 'movie', 'cinema', 'inom', 'beer', 'gimik', 'travel', 'trip', 'lingaw', 'game', 'games', 'concert', 'resort', 'swimming', 'hotel']],
    ['Others', 'want', []]
  ];
  const INC = ['Salary', 'Client pay', 'Business', 'Gift', 'Others'];
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  const pad = n => String(n).padStart(2, '0');
  const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const has = (t, w) => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i').test(t);
  const any = (t, list) => list.some(w => has(t, w));

  function guessCat(t) {
    let best = null, pos = Infinity;
    for (const [name, , words] of CATS) for (const w of words) {
      const m = new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i').exec(t);
      if (m && m.index < pos) { pos = m.index; best = name; }
    }
    return best || 'Others';
  }
  function incCat(t) {
    if (any(t, ['sweldo', 'sahod', 'salary', 'payday', '13th month', 'bonus'])) return 'Salary';
    if (any(t, ['client', 'upwork', 'invoice', 'onlinejobs', 'freelance'])) return 'Client pay';
    if (any(t, ['benta', 'nabaligya', 'sold', 'sale', 'negosyo', 'business'])) return 'Business';
    if (any(t, ['regalo', 'gift', 'gihatag'])) return 'Gift';
    return 'Others';
  }
  const INCOME_W = ['sweldo', 'sahod', 'salary', 'payday', 'kita', 'income', 'nadawat', 'nakadawat', 'received', 'got paid', 'gibayran ko', 'bonus', '13th month', 'benta', 'nabaligya', 'sold', 'regalo', 'gift', 'client', 'upwork'];
  const SAVE_W = ['ipon', 'nag-ipon', 'nag ipon', 'savings', 'save', 'saved', 'gitago', 'tago', 'alkansya'];
  const NEWDEBT_W = ['nangutang', 'nanghulam', 'utang ko', 'borrowed', 'borrow', 'loan from', 'nakautang'];
  const PAY_W = ['bayad', 'nibayad', 'nagbayad', 'gibayran', 'paid', 'pay', 'payment', 'hulog', 'amortization'];
  const MONTHLY = /(matag|kada)\s*bulan|per\s*month|monthly|a\s*month|every\s*month|\/\s*mo(nth)?\b|kada\s*sweldo/i;
  const WEEKLY = /(matag|kada)\s*semana|per\s*week|weekly|a\s*week|every\s*week|\/\s*wk\b/i;
  const YEARLY = /(matag|kada)\s*tuig|per\s*year|yearly|annual(ly)?|a\s*year|every\s*year|\/\s*yr\b/i;
  const SEMI = /twice\s*a\s*month|kinsena(s)?|kinsenas|15(th)?\s*(ug|and|&|\/)\s*(30(th)?|31(st)?|katapusan|end(\s*of\s*(the\s*)?month)?)|semi-?\s*monthly|(matag|kada)\s*kinse(nas?)?/i;
  const DAYS15 = /(every|matag|kada)\s*15\s*(ka\s*)?(days?|adlaw)/i;
  const everyOf = s => DAYS15.test(s) ? 'days15' : SEMI.test(s) ? 'semi' : MONTHLY.test(s) ? 'month' : WEEKLY.test(s) ? 'week' : YEARLY.test(s) ? 'year' : '';
  const stripEvery = s => s.replace(DAYS15, ' ').replace(SEMI, ' ');

  function relDate(t, today) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (/\b(kagahapon|kahapon|gahapon|yesterday)\b/i.test(t)) { d.setDate(d.getDate() - 1); return dstr(d); }
    let m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(t);
    if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    m = new RegExp('\\b(' + MON.join('|') + ')[a-z]*\\.?\\s+(\\d{1,2})\\b', 'i').exec(t);
    if (m) { const mo = MON.indexOf(m[1].toLowerCase().slice(0, 3)); let y = today.getFullYear(); if (mo > today.getMonth() + 1) y--; return y + '-' + pad(mo + 1) + '-' + pad(m[2]); }
    m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t);
    if (m && +m[1] <= 12 && +m[2] <= 31) { let y = m[3] ? +m[3] : today.getFullYear(); if (y < 100) y += 2000; return y + '-' + pad(m[1]) + '-' + pad(m[2]); }
    return dstr(d);
  }
  function stripDates(t) {
    return t.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, ' ').replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, ' ')
      .replace(new RegExp('\\b(' + MON.join('|') + ')[a-z]*\\.?\\s+\\d{1,2}\\b', 'ig'), ' ');
  }
  function findAmount(t) {
    const re = /(?:₱|php|\bp)?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?\s*(k\b)?/ig;
    let m;
    while ((m = re.exec(t))) {
      let v = parseFloat(m[1].replace(/,/g, '') + (m[2] || ''));
      if (m[3]) v *= 1000;
      if (v > 0) return { value: v, raw: m[0] };
    }
    return null;
  }
  const FILLER = /\b(nag|naga|nig|ni|ko|ako|akong|ang|sa|og|ug|para|ra|lang|na|karon|ganina|ganinang|kagahapon|kahapon|gahapon|yesterday|today|i|my|for|on|the|a|an|spent|spend|gasto|nagasto|gigasto|nagasto|bought|palit|nipalit|paid|bayad|nibayad|gibayran|pesos?|php|worth|ka|kay|kang|from|to|matag|kada|bulan|semana|tuig|per|every|twice|days|adlaw|month|monthly|week|weekly|year|yearly|annual|annually)\b/ig;
  function noteOf(seg, amountRaw) {
    let n = stripDates(seg).replace(amountRaw, ' ').replace(/[₱]/g, ' ').replace(FILLER, ' ').replace(/[,;.!?]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!n) return '';
    n = n.slice(0, 60);
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  function lenderOf(seg) {
    const m = /\b(?:kang|kay|ni|from|sa)\s+([A-Za-zÑñ.'-]{2,}(?:\s+[A-Z][A-Za-zÑñ.'-]+)?)/.exec(seg);
    if (!m) return '';
    const w = m[1];
    if (/^(bangko|bank)$/i.test(w)) return 'Bank';
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  function matchDebt(t, debts) {
    const low = t.toLowerCase();
    let best = null;
    for (const d of debts || []) {
      const n = String(d.name || '').toLowerCase().trim();
      if (!n) continue;
      if (low.includes(n)) { if (!best || n.length > best.name.length) best = d; continue; }
      const first = n.split(/\s+/)[0];
      if (first.length >= 3 && has(low, first) && !best) best = d;
    }
    return best;
  }

  /* Turn a chat message into entries. Returns {items, question} */
  function parseText(text, debts, today) {
    today = today || new Date();
    const raw = String(text || '').trim();
    if (!raw) return { items: [], question: false };
    const date = relDate(raw, today);
    const isQ = /\?\s*$/.test(raw) || /^(pila|how much|unsa|asa|total)\b/i.test(raw);
    const segs = stripDates(raw).replace(SEMI, ' twice a month ').replace(DAYS15, ' every 15 days ').split(/\s*(?:,(?!\d)|;|\n|\+|\bug\b|\band\b|\bpati\b|\bdayon\b)\s*/i).filter(s => s.trim());
    const items = [];
    for (const seg of segs) {
      const bare = stripEvery(seg);
      const a = findAmount(bare);
      if (!a) {
        if (items.length) { const prev = items[items.length - 1]; const extra = noteOf(seg, ''); if (extra && prev.kind !== 'newdebt') prev.note = (prev.note ? prev.note + ', ' : '') + extra; }
        continue;
      }
      const prev = items[items.length - 1];
      if (MONTHLY.test(seg) && prev && prev.kind === 'newdebt') { if (!prev.minPay) prev.minPay = a.value; continue; }
      const it = { kind: 'expense', amount: Math.round(a.value * 100) / 100, date, note: noteOf(bare, a.raw) };
      const debt = matchDebt(seg, debts);
      if (any(seg, NEWDEBT_W) || (/\butang\b/i.test(seg) && !any(seg, PAY_W))) {
        it.kind = 'newdebt'; it.lender = lenderOf(seg) || (debt && debt.name) || ''; it.note = '';
        const mm = MONTHLY.exec(raw); if (mm) { const after = findAmount(raw.slice(mm.index - 12 < 0 ? 0 : mm.index - 12)); if (after && after.value !== a.value) it.minPay = after.value; }
      } else if ((any(seg, PAY_W) && (debt || /\b(utang|loan)\b/i.test(seg))) || (debt && /\b(utang|loan|hulog)\b/i.test(seg))) {
        it.kind = 'pay'; it.debtId = debt ? debt.id : ((debts || [])[0] || {}).id || '';
      } else if (any(seg, SAVE_W)) {
        it.kind = 'save';
      } else if (any(seg, INCOME_W) && !any(seg, ['nag gasto', 'spent', 'bought', 'palit'])) {
        it.kind = 'income'; it.category = incCat(seg);
        const ev = everyOf(seg);
        if (ev) { it.kind = 'recur'; it.rk = 'income'; it.every = ev; }
      } else {
        it.category = guessCat(seg);
        if (!it.note) it.note = it.category;
        const ev = everyOf(seg);
        if (ev) { it.kind = 'recur'; it.rk = 'expense'; it.every = ev; }
      }
      items.push(it);
    }
    if (isQ && !items.length) return { items: [], question: true, category: guessCat(raw) === 'Others' ? null : guessCat(raw) };
    return { items, question: false };
  }

  /* Read a receipt / transfer screenshot's OCR text. Returns one item or null. */
  function parseReceipt(text, debts, today) {
    today = today || new Date();
    const lines = String(text || '').split(/\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const all = lines.join('\n');
    const money = s => {
      const out = []; const re = /(?:₱|php|p)?\s*(\d{1,3}(?:[,]\d{3})+(?:\.\d{2})?|\d+\.\d{2}|\d+)/ig; let m;
      while ((m = re.exec(s))) { const digits = m[1].replace(/[^\d]/g, ''); if (digits.length > 9) continue; const v = parseFloat(m[1].replace(/,/g, '')); if (v > 0 && v < 1e7) out.push({ v, dec: /\.\d{2}$/.test(m[1]) }); }
      return out;
    };
    const BAD = /sub\s*-?\s*total|total\s*(qty|quantity|items?|item\s*count|discount|savings|vat|tax|no\.?)|vatable|vat\s*-?\s*exempt|zero\s*-?\s*rated|change|tendered|points|balance\s*after|ref(erence)?\s*(no|#)|txn|transaction\s*(no|id)|mobile|tel|tin\b/i;
    const LABELS = [/grand\s*total/i, /total\s*amount\s*(due|sent|paid)?|amount\s*due|total\s*due|net\s*amount|amount\s*paid|total\s*paid/i, /\btotal\b/i, /\bamount\b/i];
    let amount = null;
    for (const L of LABELS) {
      for (let i = 0; i < lines.length && amount == null; i++) {
        if (!L.test(lines[i]) || BAD.test(lines[i])) continue;
        let nums = money(lines[i].replace(L, ' '));
        if (!nums.length && lines[i + 1] && !BAD.test(lines[i + 1])) nums = money(lines[i + 1]);
        if (nums.length) { const dec = nums.filter(n => n.dec); amount = Math.max(...(dec.length ? dec : nums).map(n => n.v)); }
      }
      if (amount != null) break;
    }
    if (amount == null) {
      const nums = lines.filter(l => !BAD.test(l)).flatMap(money).filter(n => n.dec);
      if (nums.length) amount = Math.max(...nums.map(n => n.v));
    }
    let kind = 'expense', note = '', category;
    const transfer = /sent\s*via|you\s*have\s*sent|send\s*money|express\s*send|instapay|pesonet|fund\s*transfer|transfer(red)?\s*to/i.test(all);
    const got = /you\s*have\s*received|received\s*(money\s*)?from|nadawat|incoming|credited/i.test(all);
    const debt = matchDebt(all, debts);
    if (got) { kind = 'income'; category = 'Others'; note = 'Money received'; }
    else if (debt && (transfer || /payment|bayad/i.test(all))) { kind = 'pay'; note = 'Payment to ' + debt.name; }
    else if (transfer) { category = 'Others'; note = 'Transfer'; const m = /(?:to|recipient|account\s*name)\s*:?\s*([A-Z][A-Za-z.]+(?:\s+[A-Z][A-Za-z.]*){0,2})/.exec(all); if (m) note = 'Transfer to ' + m[1]; }
    else {
      category = guessCat(all);
      const store = lines.find(l => /[A-Za-z]{3,}/.test(l) && !/official\s*receipt|sales\s*invoice|receipt|invoice|vat\s*reg|tin|tel|address|cashier/i.test(l) && (l.match(/[A-Za-z]/g) || []).length > l.length / 2);
      note = store ? store.replace(/[^A-Za-z0-9&'.\- ]/g, '').trim().slice(0, 40) : '';
    }
    const date = receiptDate(all, today);
    if (amount == null) return { item: null, text: all };
    const item = { kind, amount: Math.round(amount * 100) / 100, date, note };
    if (category) item.category = category;
    if (kind === 'pay') item.debtId = debt.id;
    return { item, text: all };
  }
  function receiptDate(t, today) {
    const ok = (y, mo, d) => { if (y < 100) y += 2000; if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null; const dt = new Date(y, mo - 1, d); const diff = (today - dt) / 864e5; return diff > -2 && diff < 400 ? dstr(dt) : null; };
    let m, r;
    if ((m = /\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/.exec(t)) && (r = ok(+m[1], +m[2], +m[3]))) return r;
    if ((m = /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/.exec(t))) { if ((r = ok(+m[3], +m[1], +m[2]))) return r; if ((r = ok(+m[3], +m[2], +m[1]))) return r; }
    if ((m = new RegExp('\\b(' + MON.join('|') + ')[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})', 'i').exec(t)) && (r = ok(+m[3], MON.indexOf(m[1].toLowerCase()) + 1, +m[2]))) return r;
    if ((m = new RegExp('\\b(\\d{1,2})\\s+(' + MON.join('|') + ')[a-z]*\\.?,?\\s+(\\d{4})', 'i').exec(t)) && (r = ok(+m[3], MON.indexOf(m[2].toLowerCase()) + 1, +m[1]))) return r;
    return dstr(today);
  }

  const api = { CATS: CATS.map(c => [c[0], c[1]]), INC, parseText, parseReceipt, guessCat, dstr, everyOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KParse = api;
})(typeof self !== 'undefined' ? self : this);

// Contract Desk core: dates, data layer, sample data and the app screens.
import { createClient } from '@supabase/supabase-js';

// ===== dates =====
// Date helpers. All dates are local "YYYY-MM-DD" strings.
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const pd = (s) => {
  const [a, b, c] = String(s || '').split('-').map(Number);
  return new Date(a || 1970, (b || 1) - 1, c || 1);
};
export const today = () => ymd(new Date());
export const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
export const monday = (s) => { const d = pd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
export const fmtD = (s) => (s ? pd(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

// ===== store =====
// Data layer. Uses Supabase when the environment variables are set.
// Without them the app runs in demo mode with sample data held in memory.

export const TABLES = ['consultants', 'leads', 'quotes', 'engagements', 'timesheets', 'expenses', 'invoices'];

// App field names that differ from database column names.
const RENAME = { start: 'start_date', end: 'end_date', date: 'spent_on' };
const BACK = Object.fromEntries(Object.entries(RENAME).map(([a, b]) => [b, a]));
const toCol = (k) => RENAME[k] || k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const toKey = (k) => BACK[k] || k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

export function toRow(obj) {
  const row = {};
  for (const [k, v] of Object.entries(obj)) row[toCol(k)] = v === '' ? null : v;
  return row;
}
export function fromRow(row) {
  const obj = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === 'updated_at') continue;
    obj[toKey(k)] = v === null ? '' : v;
  }
  return obj;
}

export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

// Remote store: load(), put(), del(), and a change listener for other viewers' edits.
export function remoteStore({ url, key }, onRemoteChange) {
  const sb = createClient(url, key);
  let timer;
  const changed = () => { clearTimeout(timer); timer = setTimeout(onRemoteChange, 400); };
  sb.channel('contract-desk').on('postgres_changes', { event: '*', schema: 'public' }, changed).subscribe();
  return {
    async load() {
      const res = await Promise.all(TABLES.map((t) => sb.from(t).select('*')));
      const data = {};
      res.forEach((r, i) => {
        if (r.error) throw r.error;
        data[TABLES[i]] = r.data.map(fromRow);
      });
      return data;
    },
    async put(table, id, obj) {
      const { error } = await sb.from(table).upsert({ ...toRow(obj), id });
      if (error) throw error;
    },
    async del(table, id) {
      const { error } = await sb.from(table).delete().eq('id', id);
      if (error) throw error;
    },
  };
}

// ===== seed =====
// Demo data for a fictional IT staffing firm, Lumen Ridge Consulting.
// Dates are relative to the current week, so the demo always looks current.

export function buildSeed(t = today()) {
  const m = monday(t);
  const w = (n) => addD(m, n);

  const consultants = [
    { id: 'c1', name: 'Priya Raman', title: 'Senior Cloud Engineer', skills: 'AWS, Azure, Terraform, migrations', pay: 78 },
    { id: 'c2', name: 'Marcus Bell', title: '.NET Developer', skills: 'C#, ASP.NET Core, SQL Server', pay: 62 },
    { id: 'c3', name: 'Elena Ortiz', title: 'Scrum Master', skills: 'Scrum, Kanban, Jira, PSM II', pay: 58 },
    { id: 'c4', name: 'Daniel Kim', title: 'Data Engineer', skills: 'Python, Spark, Snowflake, dbt', pay: 70 },
    { id: 'c5', name: 'Grace Liu', title: 'QA Analyst', skills: 'Selenium, Playwright, test plans', pay: 45 },
    { id: 'c6', name: 'Omar Haddad', title: 'Network Engineer', skills: 'Cisco, Palo Alto, SD-WAN', pay: 55 },
  ];

  const leads = [
    { id: 'l1', company: 'Brightwater Health', contact: 'Dana Fields', need: 'Cloud migration and QA support', value: 156800, stage: 'Proposal', created: w(-41) },
    { id: 'l2', company: 'Pacific Freight Lines', contact: 'Ray Molina', need: 'Data pipeline rebuild', value: 86400, stage: 'Qualified', created: w(-20) },
    { id: 'l3', company: 'Sierra Credit Union', contact: 'Janet Cho', need: 'QA team augmentation', value: 60000, stage: 'New', created: w(-1) },
    { id: 'l4', company: 'Coastal Unified School District', contact: 'Tom Avery', need: 'Network refresh, 12 campuses', value: 45000, stage: 'New', created: w(-2) },
    { id: 'l5', company: 'Redwood Insurance', contact: 'Lisa Grant', need: 'Scrum Master for claims team', value: 73600, stage: 'Won', created: w(-83) },
    { id: 'l6', company: 'Mesa Retail Group', contact: 'Ben Ortega', need: '.NET support for e-commerce', value: 124800, stage: 'Won', created: w(-105) },
    { id: 'l7', company: 'Harbor Logistics', contact: 'Nina Shah', need: 'ServiceNow admin', value: 52000, stage: 'Lost', created: w(-70) },
  ];

  const quotes = [
    { id: 'q1', number: 'Q-1001', client: 'Redwood Insurance', leadId: 'l5', status: 'Approved', created: w(-76), approved: w(-67),
      lines: [{ role: 'Scrum Master', cid: 'c3', hpw: 40, weeks: 16, bill: 115, pay: 58, start: w(-56) }] },
    { id: 'q2', number: 'Q-1002', client: 'Mesa Retail Group', leadId: 'l6', status: 'Approved', created: w(-98), approved: w(-89),
      lines: [{ role: '.NET Developer', cid: 'c2', hpw: 40, weeks: 26, bill: 120, pay: 62, start: w(-77) }] },
    { id: 'q3', number: 'Q-1003', client: 'Brightwater Health', leadId: 'l1', status: 'Sent', created: w(-18), sent: w(-12),
      lines: [
        { role: 'Senior Cloud Engineer', cid: 'c1', hpw: 40, weeks: 20, bill: 145, pay: 78, start: w(35) },
        { role: 'QA Analyst', cid: '', hpw: 40, weeks: 12, bill: 85, pay: 45, start: w(35) },
      ] },
    { id: 'q4', number: 'Q-1004', client: 'Pacific Freight Lines', leadId: 'l2', status: 'Draft', created: w(-4),
      lines: [{ role: 'Data Engineer', cid: '', hpw: 32, weeks: 20, bill: 135, pay: 70, start: w(42) }] },
  ];

  const engagements = [
    { id: 'e1', client: 'Redwood Insurance', quoteId: 'q1', consultantId: 'c3', role: 'Scrum Master', bill: 115, pay: 58, hpw: 40, start: w(-56), end: w(53) },
    { id: 'e2', client: 'Mesa Retail Group', quoteId: 'q2', consultantId: 'c2', role: '.NET Developer', bill: 120, pay: 62, hpw: 40, start: w(-77), end: w(102) },
    { id: 'e3', client: 'Northgate Bank', quoteId: '', consultantId: 'c1', role: 'Senior Cloud Engineer', bill: 150, pay: 78, hpw: 40, start: w(-182), end: w(25) },
    { id: 'e4', client: 'Lakeshore Power', quoteId: '', consultantId: 'c4', role: 'Data Engineer', bill: 135, pay: 70, hpw: 40, start: w(-119), end: w(88) },
    { id: 'e5', client: 'Mesa Retail Group', quoteId: '', consultantId: 'c5', role: 'QA Analyst', bill: 80, pay: 45, hpw: 40, start: w(-28), end: w(60) },
  ];

  const consultantOf = Object.fromEntries(engagements.map((e) => [e.id, e.consultantId]));
  const timesheets = [];
  engagements.forEach((e, i) => {
    timesheets.push({ id: `t${i + 1}`, engagementId: e.id, consultantId: consultantOf[e.id], week: w(-14), hours: 32, status: 'Approved', invoiceId: '' });
    timesheets.push({ id: `t${i + 6}`, engagementId: e.id, consultantId: consultantOf[e.id], week: w(-7), hours: e.id === 'e4' ? 38 : 40, status: 'Submitted', invoiceId: '' });
  });

  const expenses = [
    { id: 'x1', engagementId: 'e3', date: w(-13), category: 'Travel', amount: 412.6, billable: true, note: 'Onsite visit to Northgate data center', status: 'Approved', invoiceId: '' },
    { id: 'x2', engagementId: 'e2', date: w(-17), category: 'Software', amount: 89, billable: false, note: 'IDE license', status: 'Approved', invoiceId: '' },
    { id: 'x3', engagementId: 'e1', date: w(-5), category: 'Training', amount: 145.2, billable: true, note: 'Retrospective workshop materials', status: 'Pending', invoiceId: '' },
  ];

  const invoices = [
    { id: 'i1', number: 'INV-2041', client: 'Northgate Bank', engagementId: 'e3', status: 'Paid', created: w(-63), issued: w(-63), due: w(-33), paidOn: w(-38),
      lines: [{ d: 'Senior Cloud Engineer, Priya Raman, monthly hours', q: 160, r: 150 }], ts: [], ex: [] },
    { id: 'i2', number: 'INV-2042', client: 'Mesa Retail Group', engagementId: 'e2', status: 'Sent', created: w(-35), issued: w(-35), due: w(-5), paidOn: '',
      lines: [{ d: '.NET Developer, Marcus Bell, monthly hours', q: 168, r: 120 }], ts: [], ex: [] },
    { id: 'i3', number: 'INV-2043', client: 'Lakeshore Power', engagementId: 'e4', status: 'Sent', created: w(-14), issued: w(-14), due: w(16), paidOn: '',
      lines: [{ d: 'Data Engineer, Daniel Kim, four weeks', q: 160, r: 135 }], ts: [], ex: [] },
    { id: 'i4', number: 'INV-2044', client: 'Redwood Insurance', engagementId: 'e1', status: 'Paid', created: w(-35), issued: w(-35), due: w(-5), paidOn: w(-9),
      lines: [{ d: 'Scrum Master, Elena Ortiz, monthly hours', q: 160, r: 115 }], ts: [], ex: [] },
  ];

  return { consultants, leads, quotes, engagements, timesheets, expenses, invoices };
}

// ===== app =====
// Contract Desk: operations app for an IT staffing firm.
// Renders into a root element and keeps all state in one object, S.

const SHELL = `
<div class="band top"><h1>Contract Desk</h1>
<span class="co">Lumen Ridge Consulting · fictional demo data, resets nightly</span>
<span class="sync" id="sync"><b></b>Connecting</span></div>
<nav><div class="in" id="tabs"></div></nav>
<main class="band" id="view" aria-live="polite"></main>
<div id="sheet" hidden><div class="panel" role="dialog" aria-modal="true" aria-labelledby="shT"><header><h3 id="shT"></h3><button data-a="close" class="sm">Close</button></header><div id="shB"></div></div></div>
<div id="toast" role="status"></div>`;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Math.round(+n || 0).toLocaleString('en-US');
const money2 = (n) => '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '0%');
const STAGES = ['New', 'Qualified', 'Proposal', 'Won', 'Lost'];
const TABS = [['overview', 'Overview'], ['pipeline', 'Pipeline'], ['quotes', 'Quotes'], ['engagements', 'Engagements'], ['time', 'Time & expenses'], ['invoices', 'Invoices'], ['team', 'Consultants']];
const PILL = { Approved: 'g', Paid: 'g', Active: 'g', Won: 'g', Overdue: 'w', Rejected: 'w', Declined: 'w', Lost: 'w', Sent: 'd', Submitted: 'd' };
const pill = (s) => `<span class="pill ${PILL[s] || ''}">${esc(s)}</span>`;

export function start(root, { remote, seed }) {
  root.innerHTML = SHELL;
  const $ = (s) => root.querySelector(s);
  const S = {};
  TABLES.forEach((t) => (S[t] = []));
  let mode = 'wait';
  let cur = 'overview';

  /* ---------- data ---------- */
  const by = (c, id) => S[c].find((x) => x.id === id);
  const cname = (id) => by('consultants', id)?.name || 'Unassigned';
  const est = (e) => (today() < e.start ? 'Scheduled' : today() > e.end ? 'Completed' : 'Active');
  const isAct = (e) => est(e) === 'Active';
  const qTot = (q) => (q.lines || []).reduce((s, l) => s + l.hpw * l.weeks * l.bill, 0);
  const qCost = (q) => (q.lines || []).reduce((s, l) => s + l.hpw * l.weeks * l.pay, 0);
  const iTot = (i) => (i.lines || []).reduce((s, l) => s + l.q * l.r, 0);
  const iSt = (i) => (i.status === 'Sent' && i.due < today() ? 'Overdue' : i.status);
  const nextNo = (c, p, base) => Math.max(base, ...S[c].map((x) => parseInt(String(x.number || '').replace(p, '')) || 0)) + 1;

  function toast(m) {
    const t = $('#toast'); t.textContent = m; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3800);
  }
  async function reload() {
    if (!remote) return;
    try { Object.assign(S, await remote.load()); mode = 'live'; } catch (e) { mode = 'error'; }
    render();
  }
  // Write locally first so the screen updates at once, then save to the database.
  async function put(c, id, data) {
    const r = { ...data, id }, a = S[c], i = a.findIndex((x) => x.id === id);
    i < 0 ? a.push(r) : (a[i] = r);
    render();
    if (!remote) return;
    try { await remote.put(c, id, data); } catch (e) { toast('Could not save that change.'); reload(); throw e; }
  }
  async function del(c, id) {
    S[c] = S[c].filter((x) => x.id !== id);
    render();
    if (!remote) return;
    try { await remote.del(c, id); } catch (e) { toast('Could not delete.'); reload(); throw e; }
  }
  function unbilled() {
    const ts = S.timesheets.filter((t) => t.status === 'Approved' && !t.invoiceId);
    const ex = S.expenses.filter((x) => x.status === 'Approved' && x.billable && !x.invoiceId);
    let amt = 0;
    ts.forEach((t) => (amt += t.hours * (by('engagements', t.engagementId)?.bill || 0)));
    ex.forEach((x) => (amt += +x.amount));
    return { ts, ex, amt, hrs: ts.reduce((s, t) => s + t.hours, 0) };
  }

  /* ---------- views ---------- */
  function badge(k) {
    if (k === 'time') return S.timesheets.filter((t) => t.status === 'Submitted').length + S.expenses.filter((x) => x.status === 'Pending').length;
    if (k === 'invoices') return S.invoices.filter((i) => iSt(i) === 'Overdue' || i.status === 'Draft').length;
    return 0;
  }
  function render() {
    $('#tabs').innerHTML = TABS.map(([k, l]) => { const b = badge(k); return `<a href="#${k}" class="${k === cur ? 'cur' : ''}">${l}${b ? `<span>${b}</span>` : ''}</a>`; }).join('');
    const s = $('#sync');
    s.className = 'sync ' + (mode === 'live' ? 'on' : mode === 'error' ? 'off' : '');
    s.innerHTML = '<b></b>' + ({ live: 'Live database', demo: 'Demo mode, changes are not saved', error: "Database can't be reached", wait: 'Connecting' }[mode]);
    $('#view').innerHTML = (V[cur] || V.overview)();
  }

  const V = {};
  V.overview = () => {
    const ub = unbilled(), t = today(), ar = S.invoices.filter((i) => i.status === 'Sent'), od = ar.filter((i) => i.due < t);
    const act = S.engagements.filter(isAct);
    const wk = act.reduce((s, e) => s + e.hpw * e.bill, 0), wkc = act.reduce((s, e) => s + e.hpw * e.pay, 0);
    const busy = new Set(act.map((e) => e.consultantId)), bench = S.consultants.filter((c) => !busy.has(c.id));
    const pipe = S.leads.filter((l) => !['Won', 'Lost'].includes(l.stage));
    const subm = S.timesheets.filter((x) => x.status === 'Submitted'), pend = S.expenses.filter((x) => x.status === 'Pending');
    const ending = act.filter((e) => diff(t, e.end) <= 30), sentQ = S.quotes.filter((q) => q.status === 'Sent'), drafts = S.invoices.filter((i) => i.status === 'Draft');
    const items = [];
    if (subm.length) items.push([`${subm.length} timesheet${subm.length > 1 ? 's' : ''} waiting for approval`, 'Review', 'go', 'time']);
    if (pend.length) items.push([`${pend.length} expense${pend.length > 1 ? 's' : ''} waiting for approval`, 'Review', 'go', 'time']);
    if (ub.amt > 0) items.push([`${money(ub.amt)} approved and not yet invoiced`, 'Generate invoices', 'geninv', '']);
    if (drafts.length) items.push([`${drafts.length} draft invoice${drafts.length > 1 ? 's' : ''} ready to send`, 'Open', 'go', 'invoices']);
    od.forEach((i) => items.push([`${i.number} for ${i.client} is ${diff(i.due, t)} days overdue (${money(iTot(i))})`, 'Open', 'inv', i.id, 1]));
    ending.forEach((e) => items.push([`${cname(e.consultantId)} rolls off ${e.client} on ${fmtD(e.end)}`, 'Plan', 'go', 'engagements', 1]));
    bench.forEach((c) => items.push([`${c.name} is on the bench`, 'View', 'go', 'team']));
    sentQ.forEach((q) => items.push([`${q.number} to ${q.client} is awaiting a decision`, 'Open', 'go', 'quotes']));
    const byC = {};
    act.forEach((e) => { const o = (byC[e.client] ??= { r: 0, c: 0 }); o.r += (e.hpw * e.bill * 52) / 12; o.c += (e.hpw * e.pay * 52) / 12; });
    const rows = Object.entries(byC).sort((a, b) => b[1].r - a[1].r), mx = Math.max(1, ...rows.map((r) => r[1].r));
    return `<section class="hero"><div class="fieldc"><p>Ready to bill</p><div class="big">${money(ub.amt)}</div>
    <p>${ub.hrs} approved hours and ${ub.ex.length} billable expense${ub.ex.length === 1 ? '' : 's'} not yet invoiced.</p>
    <p>Open receivables ${money(ar.reduce((s, i) => s + iTot(i), 0))}${od.length ? `, of which ${money(od.reduce((s, i) => s + iTot(i), 0))} is overdue` : ''}.</p>
    ${ub.amt > 0 ? '<div><button class="pri" data-a="geninv">Generate invoices</button></div>' : ''}</div>
    <div class="att"><h2>Needs attention</h2>${items.length ? `<ul>${items.map((i) => `<li class="${i[4] ? 'w' : ''}"><span>${esc(i[0])}</span><button class="sm" data-a="${i[2]}" data-id="${esc(i[3])}">${i[1]}</button></li>`).join('')}</ul>` : '<p class="empty">Nothing needs attention right now.</p>'}</div></section>
    <div class="kpis"><div class="kpi"><small>Active engagements</small><b>${act.length}</b><small>${busy.size} billing, ${bench.length} on bench</small></div>
    <div class="kpi"><small>Weekly billing run rate</small><b>${money(wk)}</b><small>at scheduled hours</small></div>
    <div class="kpi"><small>Gross margin</small><b>${pct(wk - wkc, wk)}</b><small>${money(wk - wkc)} a week</small></div>
    <div class="kpi"><small>Open pipeline</small><b>${money(pipe.reduce((s, l) => s + +l.value, 0))}</b><small>${pipe.length} leads in progress</small></div></div>
    <section class="sec"><h2>Monthly run rate by client</h2>${rows.length ? `<div class="bars">${rows.map(([k, o]) => `<div class="r"><span>${esc(k)}</span><div class="t"><div class="f" style="width:${(o.r / mx) * 100}%"></div><div class="m" style="width:${((o.r - o.c) / mx) * 100}%"></div></div><span class="num">${money(o.r)}</span></div>`).join('')}</div><p class="note">Black is revenue. Green is the gross margin inside it.</p>` : '<p class="empty">No active engagements.</p>'}</section>`;
  };

  V.pipeline = () => `<div class="head"><h2>Pipeline</h2><button class="pri" data-a="lnew">Add lead</button></div>
  <div class="board">${STAGES.map((st) => {
    const L = S.leads.filter((l) => l.stage === st);
    return `<div class="col"><h3>${st}<span class="num">${money(L.reduce((s, l) => s + +l.value, 0))}</span></h3>
    ${L.map((l) => `<div class="lead"><b>${esc(l.company)}</b><p>${esc(l.need)}<br>${esc(l.contact)} · ${money(l.value)}</p><div class="row">
    ${st !== 'New' ? `<button class="sm" data-a="lmove" data-id="${esc(l.id)}" data-d="-1" aria-label="Move back">←</button>` : ''}${st !== 'Lost' ? `<button class="sm" data-a="lmove" data-id="${esc(l.id)}" data-d="1" aria-label="Move forward">→</button>` : ''}
    <button class="sm" data-a="ledit" data-id="${esc(l.id)}">Edit</button>${['Qualified', 'Proposal'].includes(st) ? `<button class="sm" data-a="qfromlead" data-id="${esc(l.id)}">Quote</button>` : ''}</div></div>`).join('') || '<p class="note" style="padding:0 4px">None</p>'}</div>`;
  }).join('')}</div>`;

  V.quotes = () => {
    const Q = [...S.quotes].sort((a, b) => String(b.number).localeCompare(a.number));
    return `<div class="head"><h2>Quotes</h2><button class="pri" data-a="qnew">New quote</button></div>
    ${Q.length ? `<table class="stack"><thead><tr><th>Quote</th><th>Client</th><th>Roles</th><th class="num">Value</th><th class="num">Margin</th><th>Status</th><th></th></tr></thead><tbody>
    ${Q.map((q) => `<tr><td>${esc(q.number)}</td><td>${esc(q.client)}</td><td>${(q.lines || []).map((l) => esc(l.role)).join(', ')}</td><td class="num">${money(qTot(q))}</td><td class="num">${pct(qTot(q) - qCost(q), qTot(q))}</td><td>${pill(q.status)}</td>
    <td><div class="row">${q.status === 'Draft' ? `<button class="sm" data-a="qedit" data-id="${esc(q.id)}">Edit</button><button class="sm" data-a="qsend" data-id="${esc(q.id)}">Mark sent</button>` : ''}
    ${q.status === 'Sent' ? `<button class="sm pri" data-a="qok" data-id="${esc(q.id)}">Approve</button><button class="sm" data-a="qno" data-id="${esc(q.id)}">Declined</button>` : ''}</div></td></tr>`).join('')}</tbody></table>
    <p class="note">Approving a quote creates one engagement per role and moves the linked lead to Won.</p>` : '<p class="empty">No quotes yet. Create one from a qualified lead or with New quote.</p>'}`;
  };

  V.engagements = () => {
    const t = today(), from = monday(addD(t, -28)), W = 16, span = W * 7, to = addD(from, span);
    const E = S.engagements, people = [...S.consultants];
    if (E.some((e) => !by('consultants', e.consultantId))) people.push({ id: '', name: 'Unassigned' });
    const x = (d) => Math.max(0, Math.min(100, (diff(from, d) / span) * 100));
    let ticks = '';
    for (let i = 0; i < W; i++) { const d = addD(from, i * 7); if (i === 0 || pd(d).getDate() <= 7) ticks += `<span style="left:${(i / W) * 100}%">${pd(d).toLocaleDateString('en-US', { month: 'short' })}</span>`; }
    const lanes = people.map((p) => {
      const mine = E.filter((e) => (e.consultantId || '') === p.id && e.end >= from && e.start <= to);
      return `<div class="r"><span>${esc(p.name.split(' ')[0])}</span><div class="lane">${mine.map((e) => `<div class="bar ${est(e) === 'Scheduled' ? 's' : ''}" style="left:${x(e.start)}%;width:${Math.max(2, x(addD(e.end, 1)) - x(e.start))}%" title="${esc(e.client)}">${esc(e.client)}</div>`).join('')}<div class="now" style="left:${x(t)}%"></div></div></div>`;
    }).join('');
    return `<div class="head"><h2>Engagements</h2><button class="pri" data-a="enew">Add engagement</button></div>
    <div class="tl"><div class="r"><span></span><div class="ticks">${ticks}</div></div>${lanes || '<p class="note">Add consultants to see the schedule.</p>'}<p class="note">Next 12 weeks and the last 4. Red line is today. Green bars have not started.</p></div>
    ${E.length ? `<table class="stack"><thead><tr><th>Client</th><th>Consultant</th><th>Role</th><th>Dates</th><th class="num">Bill / pay</th><th class="num">Margin</th><th>Status</th><th></th></tr></thead><tbody>
    ${[...E].sort((a, b) => a.end.localeCompare(b.end)).map((e) => `<tr><td>${esc(e.client)}</td><td>${esc(cname(e.consultantId))}</td><td>${esc(e.role)}</td><td>${fmtD(e.start)} to ${fmtD(e.end)}</td><td class="num">$${esc(e.bill)} / $${esc(e.pay)}</td><td class="num">${pct(e.bill - e.pay, e.bill)}</td><td>${pill(est(e))}</td><td><button class="sm" data-a="eedit" data-id="${esc(e.id)}">Edit</button></td></tr>`).join('')}</tbody></table>` : '<p class="empty">No engagements yet.</p>'}`;
  };

  V.time = () => {
    const T = [...S.timesheets].sort((a, b) => (a.status === 'Submitted' ? 0 : 1) - (b.status === 'Submitted' ? 0 : 1) || b.week.localeCompare(a.week));
    const X = [...S.expenses].sort((a, b) => (a.status === 'Pending' ? 0 : 1) - (b.status === 'Pending' ? 0 : 1) || b.date.localeCompare(a.date));
    const ns = T.filter((t) => t.status === 'Submitted').length;
    return `<div class="head"><h2>Timesheets</h2><div class="row">${ns ? `<button data-a="tall">Approve all ${ns}</button>` : ''}<button class="pri" data-a="tnew">Log hours</button></div></div>
    ${T.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Week of</th><th>Consultant</th><th>Client</th><th class="num">Hours</th><th class="num">Billable</th><th>Status</th><th></th></tr></thead><tbody>
    ${T.map((t) => { const e = by('engagements', t.engagementId); return `<tr><td>${fmtD(t.week)}</td><td>${esc(cname(t.consultantId))}</td><td>${esc(e?.client)}</td><td class="num">${esc(t.hours)}</td><td class="num">${money(t.hours * (e?.bill || 0))}</td><td>${t.invoiceId ? '<span class="pill">Invoiced</span>' : pill(t.status)}</td>
    <td>${t.status === 'Submitted' ? `<div class="row"><button class="sm pri" data-a="tok" data-id="${esc(t.id)}">Approve</button><button class="sm" data-a="tno" data-id="${esc(t.id)}">Reject</button></div>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">No timesheets yet.</p>'}
    <div class="head" style="margin-top:32px"><h2>Expenses</h2><button class="pri" data-a="xnew">Add expense</button></div>
    ${X.length ? `<table class="stack"><thead><tr><th>Date</th><th>Client</th><th>Category</th><th>Note</th><th class="num">Amount</th><th>Billable</th><th>Status</th><th></th></tr></thead><tbody>
    ${X.map((x) => `<tr><td>${fmtD(x.date)}</td><td>${esc(by('engagements', x.engagementId)?.client)}</td><td>${esc(x.category)}</td><td>${esc(x.note)}</td><td class="num">${money2(x.amount)}</td><td>${x.billable ? 'Yes' : 'No'}</td><td>${x.invoiceId ? '<span class="pill">Invoiced</span>' : pill(x.status)}</td>
    <td>${x.status === 'Pending' ? `<button class="sm pri" data-a="xok" data-id="${esc(x.id)}">Approve</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">No expenses yet.</p>'}`;
  };

  V.invoices = () => {
    const I = [...S.invoices].sort((a, b) => String(b.number).localeCompare(a.number)), ub = unbilled();
    const sum = (s) => I.filter((i) => iSt(i) === s).reduce((a, i) => a + iTot(i), 0);
    return `<div class="head"><h2>Invoices</h2><button class="pri" data-a="geninv"${ub.amt > 0 ? '' : ' disabled'}>Generate invoices${ub.amt > 0 ? ` (${money(ub.amt)})` : ''}</button></div>
    <div class="strip">${['Draft', 'Sent', 'Overdue', 'Paid'].map((s) => `<div class="kpi"><small>${s}</small><b>${money(sum(s))}</b></div>`).join('')}</div>
    ${I.length ? `<table class="stack"><thead><tr><th>Invoice</th><th>Client</th><th>Issued</th><th>Due</th><th class="num">Total</th><th>Status</th></tr></thead><tbody>
    ${I.map((i) => `<tr class="click" data-a="inv" data-id="${esc(i.id)}" tabindex="0"><td>${esc(i.number)}</td><td>${esc(i.client)}</td><td>${fmtD(i.issued)}</td><td>${fmtD(i.due)}</td><td class="num">${money2(iTot(i))}</td><td>${pill(iSt(i))}</td></tr>`).join('')}</tbody></table>
    <p class="note">Generate invoices bundles approved, unbilled hours and billable expenses into one draft per engagement, net 30.</p>` : '<p class="empty">No invoices yet. Approve timesheets, then generate invoices.</p>'}`;
  };

  V.team = () => {
    const t = today(), since = addD(monday(t), -28);
    return `<div class="head"><h2>Consultants</h2><button class="pri" data-a="cnew">Add consultant</button></div>
    ${S.consultants.length ? `<div class="cards">${S.consultants.map((c) => {
      const e = S.engagements.find((e) => e.consultantId === c.id && isAct(e));
      const nx = S.engagements.filter((e) => e.consultantId === c.id && e.start > t).sort((a, b) => a.start.localeCompare(b.start))[0];
      const h = S.timesheets.filter((x) => x.consultantId === c.id && x.week >= since && x.status !== 'Rejected').reduce((s, x) => s + x.hours, 0);
      const u = Math.min(100, Math.round((h / 160) * 100));
      return `<div class="card"><div class="row" style="justify-content:space-between"><h3>${esc(c.name)}</h3>${e ? pill('Active') : '<span class="pill w">Bench</span>'}</div>
      <p>${esc(c.title)} · pay $${esc(c.pay)}/hr</p><p>${esc(c.skills)}</p>
      <p>${e ? `At ${esc(e.client)} until ${fmtD(e.end)}` : nx ? `Starts at ${esc(nx.client)} on ${fmtD(nx.start)}` : 'No upcoming engagement'}</p>
      <div class="meter"><i style="width:${u}%"></i></div><p>${u}% utilized over the last 4 weeks (${h} hrs)</p>
      <button class="sm" data-a="cedit" data-id="${esc(c.id)}">Edit</button></div>`;
    }).join('')}</div>` : '<p class="empty">No consultants yet.</p>'}`;
  };

  /* ---------- forms ---------- */
  const openSheet = () => { $('#sheet').hidden = false; setTimeout(() => $('#shB').querySelector('input,select,button')?.focus(), 50); };
  const closeSheet = () => { $('#sheet').hidden = true; $('#shB').innerHTML = ''; };
  function fld(f) {
    const id = 'f_' + f.k, v = f.val ?? '';
    if (f.type === 'select') return `<label for="${id}">${esc(f.label)}</label><select id="${id}">${f.opts.map((o) => `<option value="${esc(o[0])}"${String(o[0]) === String(v) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    if (f.type === 'check') return `<label class="chk"><input type="checkbox" id="${id}"${v ? ' checked' : ''}> ${esc(f.label)}</label>`;
    return `<label for="${id}">${esc(f.label)}</label><input id="${id}" type="${f.type || 'text'}" value="${esc(v)}"${f.req ? ' required' : ''}${f.type === 'number' ? ' step="any" min="0"' : ''}>`;
  }
  function form(title, fields, save) {
    $('#shT').textContent = title;
    $('#shB').innerHTML = `<form id="f">${fields.map(fld).join('')}<div class="row end"><button type="button" data-a="close">Cancel</button><button class="pri">Save</button></div></form>`;
    openSheet();
    $('#f').onsubmit = async (ev) => {
      ev.preventDefault();
      const v = {};
      fields.forEach((f) => { const el = $('#f_' + f.k); v[f.k] = f.type === 'check' ? el.checked : f.type === 'number' ? +el.value : el.value.trim(); });
      try { await save(v); closeSheet(); } catch (e) { /* message already shown */ }
    };
  }
  const engOpts = () => S.engagements.filter((e) => est(e) !== 'Completed').map((e) => [e.id, `${e.client}, ${cname(e.consultantId)}`]);
  const conOpts = () => [['', 'Unassigned'], ...S.consultants.map((c) => [c.id, c.name])];

  function leadForm(l = { stage: 'New' }) {
    form(l.id ? 'Edit lead' : 'New lead', [
      { k: 'company', label: 'Company', val: l.company, req: 1 }, { k: 'contact', label: 'Contact', val: l.contact },
      { k: 'need', label: 'What they need', val: l.need }, { k: 'value', label: 'Estimated value ($)', type: 'number', val: l.value ?? 0 },
      { k: 'stage', label: 'Stage', type: 'select', opts: STAGES.map((s) => [s, s]), val: l.stage },
    ], (v) => put('leads', l.id || uid('l'), { ...l, ...v, created: l.created || today() }));
  }
  function engForm(e) {
    e = e || { hpw: 40, start: addD(monday(today()), 7), end: addD(monday(today()), 7 * 13 - 3) };
    form(e.id ? 'Edit engagement' : 'New engagement', [
      { k: 'client', label: 'Client', val: e.client, req: 1 }, { k: 'consultantId', label: 'Consultant', type: 'select', opts: conOpts(), val: e.consultantId },
      { k: 'role', label: 'Role', val: e.role, req: 1 }, { k: 'bill', label: 'Bill rate ($/hr)', type: 'number', val: e.bill },
      { k: 'pay', label: 'Pay rate ($/hr)', type: 'number', val: e.pay }, { k: 'hpw', label: 'Hours per week', type: 'number', val: e.hpw },
      { k: 'start', label: 'Start', type: 'date', val: e.start, req: 1 }, { k: 'end', label: 'End', type: 'date', val: e.end, req: 1 },
    ], (v) => { if (v.end < v.start) { toast('End date is before the start date.'); throw new Error('dates'); } return put('engagements', e.id || uid('e'), { quoteId: '', ...e, ...v }); });
  }
  function conForm(c = {}) {
    form(c.id ? 'Edit consultant' : 'New consultant', [
      { k: 'name', label: 'Name', val: c.name, req: 1 }, { k: 'title', label: 'Title', val: c.title },
      { k: 'skills', label: 'Skills', val: c.skills }, { k: 'pay', label: 'Pay rate ($/hr)', type: 'number', val: c.pay },
    ], (v) => put('consultants', c.id || uid('c'), { ...c, ...v }));
  }

  const newLine = () => ({ role: '', cid: '', hpw: 40, weeks: 12, bill: 120, pay: 60, start: addD(monday(today()), 14) });
  const qLine = (l) => `<fieldset class="ql"><div class="w2"><label>Role</label><input class="lr" required value="${esc(l.role)}"></div><div class="w2"><label>Consultant</label><select class="lc">${conOpts().map((o) => `<option value="${esc(o[0])}"${o[0] === (l.cid || '') ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>
  <div><label>Hrs/week</label><input class="lh" type="number" min="1" step="any" value="${esc(l.hpw)}"></div><div><label>Weeks</label><input class="lw" type="number" min="1" step="1" value="${esc(l.weeks)}"></div>
  <div><label>Bill $/hr</label><input class="lb" type="number" min="0" step="any" value="${esc(l.bill)}"></div><div><label>Pay $/hr</label><input class="lp" type="number" min="0" step="any" value="${esc(l.pay)}"></div>
  <div class="w2"><label>Start</label><input class="ls" type="date" required value="${esc(l.start)}"></div><div class="w2" style="align-self:end"><button type="button" class="sm" data-a="qdel">Remove role</button></div></fieldset>`;
  const readLines = () => [...root.querySelectorAll('fieldset.ql')].map((f) => ({
    role: f.querySelector('.lr').value.trim(), cid: f.querySelector('.lc').value, hpw: +f.querySelector('.lh').value || 0,
    weeks: +f.querySelector('.lw').value || 0, bill: +f.querySelector('.lb').value || 0, pay: +f.querySelector('.lp').value || 0, start: f.querySelector('.ls').value,
  }));
  const qSum = () => { const q = { lines: readLines() }, t = qTot(q); $('#qsum').textContent = `Total ${money(t)} · margin ${pct(t - qCost(q), t)}`; };
  function quoteForm(q) {
    q = q || { client: '', leadId: '', status: 'Draft', lines: [newLine()] };
    $('#shT').textContent = q.id ? 'Edit ' + q.number : 'New quote';
    $('#shB').innerHTML = `<form id="f"><label for="qc">Client</label><input id="qc" required value="${esc(q.client)}"><label for="ql">Linked lead</label><select id="ql">${[['', 'No linked lead'], ...S.leads.map((l) => [l.id, l.company])].map((o) => `<option value="${esc(o[0])}"${o[0] === q.leadId ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>
    <div id="qlines">${q.lines.map(qLine).join('')}</div><button type="button" data-a="qadd">Add role</button><p class="qsum" id="qsum"></p><div class="row end"><button type="button" data-a="close">Cancel</button><button class="pri">Save draft</button></div></form>`;
    openSheet(); qSum();
    const f = $('#f');
    f.oninput = qSum;
    $('#ql').onchange = () => { const l = by('leads', $('#ql').value); if (l && !$('#qc').value) $('#qc').value = l.company; };
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const lines = readLines();
      if (!lines.length) { toast('Add at least one role.'); return; }
      try {
        await put('quotes', q.id || uid('q'), { sent: '', approved: '', ...q, client: $('#qc').value.trim(), leadId: $('#ql').value, lines, number: q.number || 'Q-' + nextNo('quotes', 'Q-', 1000), created: q.created || today() });
        closeSheet();
      } catch (e) { /* shown */ }
    };
  }

  function invView(i) {
    const st = iSt(i);
    $('#shT').textContent = `${i.number} · ${i.client}`;
    $('#shB').innerHTML = `<p>${pill(st)} ${i.issued ? `Issued ${fmtD(i.issued)}, due ${fmtD(i.due)}` : 'Not sent yet'}${i.paidOn ? `, paid ${fmtD(i.paidOn)}` : ''}</p>
    <div class="scroll"><table class="inv"><thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th>Amount</th></tr></thead><tbody>${(i.lines || []).map((l) => `<tr><td>${esc(l.d)}</td><td class="num">${esc(l.q)}</td><td class="num">${money2(l.r)}</td><td class="num">${money2(l.q * l.r)}</td></tr>`).join('')}
    <tr><td colspan="3"><b>Total</b></td><td class="num"><b>${money2(iTot(i))}</b></td></tr></tbody></table></div>
    <div class="row end" style="margin-top:16px"><button data-a="icopy" data-id="${esc(i.id)}">Copy as text</button>
    ${i.status === 'Draft' ? `<button data-a="idel" data-id="${esc(i.id)}">Delete draft</button><button class="pri" data-a="isend" data-id="${esc(i.id)}">Mark sent</button>` : ''}
    ${i.status === 'Sent' ? `<button class="pri" data-a="ipaid" data-id="${esc(i.id)}">Mark paid</button>` : ''}</div>`;
    openSheet();
  }

  /* ---------- actions ---------- */
  const A = {
    close: closeSheet,
    go: (k) => { location.hash = k; },
    lnew: () => leadForm(),
    ledit: (id) => leadForm(by('leads', id)),
    lmove: async (id, b) => { const l = by('leads', id), i = STAGES.indexOf(l.stage) + +b.dataset.d; if (i >= 0 && i < STAGES.length) await put('leads', id, { ...l, stage: STAGES[i] }); },
    qnew: () => quoteForm(),
    qedit: (id) => quoteForm(by('quotes', id)),
    qfromlead: (id) => { const l = by('leads', id); quoteForm({ client: l.company, leadId: l.id, status: 'Draft', lines: [newLine()] }); },
    qadd: () => { $('#qlines').insertAdjacentHTML('beforeend', qLine(newLine())); qSum(); },
    qdel: (id, b) => { b.closest('fieldset').remove(); qSum(); },
    qsend: async (id) => {
      const q = by('quotes', id);
      await put('quotes', id, { ...q, status: 'Sent', sent: today() });
      const l = by('leads', q.leadId);
      if (l && ['New', 'Qualified'].includes(l.stage)) await put('leads', l.id, { ...l, stage: 'Proposal' });
      toast('Quote marked sent. Its lead moved to Proposal.');
    },
    qno: async (id) => {
      const q = by('quotes', id);
      await put('quotes', id, { ...q, status: 'Declined' });
      const l = by('leads', q.leadId);
      if (l) await put('leads', l.id, { ...l, stage: 'Lost' });
      toast('Quote declined. Its lead moved to Lost.');
    },
    qok: async (id) => {
      const q = by('quotes', id);
      let n = 0;
      for (const l of q.lines || []) {
        await put('engagements', uid('e'), { client: q.client, quoteId: q.id, consultantId: l.cid || '', role: l.role, bill: l.bill, pay: l.pay, hpw: l.hpw, start: l.start, end: addD(l.start, l.weeks * 7 - 3) });
        n++;
      }
      await put('quotes', id, { ...q, status: 'Approved', approved: today() });
      const ld = by('leads', q.leadId);
      if (ld) await put('leads', ld.id, { ...ld, stage: 'Won' });
      toast(`Quote approved. ${n} engagement${n > 1 ? 's' : ''} created${ld ? ' and the lead moved to Won' : ''}.`);
    },
    enew: () => engForm(),
    eedit: (id) => engForm(by('engagements', id)),
    cnew: () => conForm(),
    cedit: (id) => conForm(by('consultants', id)),
    tnew: () => {
      const o = engOpts();
      if (!o.length) { toast('Add an engagement first.'); return; }
      form('Log hours', [
        { k: 'engagementId', label: 'Engagement', type: 'select', opts: o, val: o[0][0] },
        { k: 'week', label: 'Any day in the week', type: 'date', val: monday(today()), req: 1 },
        { k: 'hours', label: 'Hours', type: 'number', val: 40, req: 1 },
      ], (v) => { const e = by('engagements', v.engagementId); return put('timesheets', uid('t'), { engagementId: e.id, consultantId: e.consultantId, week: monday(v.week), hours: v.hours, status: 'Submitted', invoiceId: '' }); });
    },
    tok: (id) => put('timesheets', id, { ...by('timesheets', id), status: 'Approved' }),
    tno: (id) => put('timesheets', id, { ...by('timesheets', id), status: 'Rejected' }),
    tall: async () => {
      const L = S.timesheets.filter((t) => t.status === 'Submitted');
      for (const t of L) await put('timesheets', t.id, { ...t, status: 'Approved' });
      toast(`${L.length} timesheets approved.`);
    },
    xnew: () => {
      const o = engOpts();
      if (!o.length) { toast('Add an engagement first.'); return; }
      form('Add expense', [
        { k: 'engagementId', label: 'Engagement', type: 'select', opts: o, val: o[0][0] },
        { k: 'date', label: 'Date', type: 'date', val: today(), req: 1 },
        { k: 'category', label: 'Category', type: 'select', opts: ['Travel', 'Software', 'Training', 'Equipment', 'Other'].map((x) => [x, x]), val: 'Travel' },
        { k: 'amount', label: 'Amount ($)', type: 'number', val: '', req: 1 },
        { k: 'note', label: 'Note', val: '' },
        { k: 'billable', label: 'Bill to client', type: 'check', val: true },
      ], (v) => put('expenses', uid('x'), { ...v, status: 'Pending', invoiceId: '' }));
    },
    xok: (id) => put('expenses', id, { ...by('expenses', id), status: 'Approved' }),
    geninv: async () => {
      const ub = unbilled(), g = {};
      ub.ts.forEach((t) => (g[t.engagementId] ??= { ts: [], ex: [] }).ts.push(t));
      ub.ex.forEach((x) => (g[x.engagementId] ??= { ts: [], ex: [] }).ex.push(x));
      let n = nextNo('invoices', 'INV-', 2000), made = 0;
      for (const [eid, o] of Object.entries(g)) {
        const e = by('engagements', eid);
        if (!e) continue;
        const id = uid('i');
        const lines = [
          ...o.ts.sort((a, b) => a.week.localeCompare(b.week)).map((t) => ({ d: `${e.role}, ${cname(t.consultantId)}, week of ${fmtD(t.week)}`, q: t.hours, r: e.bill })),
          ...o.ex.map((x) => ({ d: `Expense: ${x.category}${x.note ? ', ' + x.note : ''}`, q: 1, r: +x.amount })),
        ];
        await put('invoices', id, { number: 'INV-' + n++, client: e.client, engagementId: eid, status: 'Draft', created: today(), issued: '', due: '', paidOn: '', lines, ts: o.ts.map((t) => t.id), ex: o.ex.map((x) => x.id) });
        for (const t of o.ts) await put('timesheets', t.id, { ...t, invoiceId: id });
        for (const x of o.ex) await put('expenses', x.id, { ...x, invoiceId: id });
        made++;
      }
      toast(made ? `${made} draft invoice${made > 1 ? 's' : ''} created for ${money(ub.amt)}.` : 'Nothing to invoice.');
      if (made) location.hash = 'invoices';
    },
    inv: (id) => invView(by('invoices', id)),
    isend: async (id) => {
      const i = by('invoices', id), t = today();
      await put('invoices', id, { ...i, status: 'Sent', issued: t, due: addD(t, 30) });
      invView(by('invoices', id));
      toast('Invoice marked sent, due in 30 days.');
    },
    ipaid: async (id) => { await put('invoices', id, { ...by('invoices', id), status: 'Paid', paidOn: today() }); invView(by('invoices', id)); },
    idel: async (id, b) => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete'; return; }
      const i = by('invoices', id);
      for (const t of S.timesheets.filter((t) => t.invoiceId === id)) await put('timesheets', t.id, { ...t, invoiceId: '' });
      for (const x of S.expenses.filter((x) => x.invoiceId === id)) await put('expenses', x.id, { ...x, invoiceId: '' });
      await del('invoices', id);
      closeSheet();
      toast(`${i.number} deleted. Its hours and expenses are unbilled again.`);
    },
    icopy: async (id) => {
      const i = by('invoices', id);
      const txt = [`${i.number}  ${i.client}`, i.issued ? `Issued ${i.issued}, due ${i.due}` : 'Draft', ...(i.lines || []).map((l) => `${l.d}  ${l.q} x ${money2(l.r)} = ${money2(l.q * l.r)}`), `Total ${money2(iTot(i))}`].join('\n');
      try { await navigator.clipboard.writeText(txt); toast('Invoice copied.'); } catch (e) { toast('Copy is blocked in this browser.'); }
    },
  };

  /* ---------- wiring ---------- */
  const onClick = (e) => {
    if (e.target.id === 'sheet') { closeSheet(); return; }
    const b = e.target.closest('[data-a]');
    if (!b || !root.contains(b)) return;
    const f = A[b.dataset.a];
    if (f) { e.preventDefault(); Promise.resolve(f(b.dataset.id, b)).catch(() => {}); }
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
    if (e.key === 'Enter' && e.target.matches?.('tr.click')) e.target.click();
  };
  const route = () => { const h = location.hash.slice(1); cur = TABS.some((t) => t[0] === h) ? h : 'overview'; render(); window.scrollTo(0, 0); };
  root.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', route);
  route();

  if (remote) reload();
  else { Object.assign(S, seed()); mode = 'demo'; render(); }

  return { reload, stop: () => { root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', route); } };
}

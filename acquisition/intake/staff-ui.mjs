import { leadRoles, requestTypes, stages } from './contract.mjs';

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const html = value => String(value ?? '').replace(/[&<>"']/g, character => escapes[character]);
const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' });
const date = value => value ? dateFormat.format(new Date(value)) + ' EAT' : 'None';

export const styles = `
:root{color-scheme:light;--ink:#193329;--muted:#52675c;--border:#cedbcf;--forest:#19382d;--leaf:#e5efda;--paper:#fff;--field:#f5f6f2}
*,*::before,*::after{box-sizing:border-box}body{background:var(--field);color:var(--ink);font:1rem/1.55 system-ui,sans-serif;margin:0}
header{background:var(--forest);color:var(--paper);padding:.8rem 1rem}header>div,main{max-width:65rem;margin:0 auto}
header>div{display:flex;justify-content:space-between;gap:1rem;align-items:center}header a{color:inherit;font-weight:700}
main{padding:2rem 1rem 4rem}h1,h2,h3{line-height:1.15;margin:0 0 .75rem}h1{font-size:clamp(1.8rem,4vw,2.65rem)}
a{color:#255842;text-underline-offset:3px}p{margin:0 0 .75rem}.muted{color:var(--muted)}
.skip{position:absolute;left:1rem;top:1rem;transform:translateY(-160%);background:var(--paper);color:var(--ink);padding:.5rem}.skip:focus{transform:none}
.panel{background:var(--paper);border:1px solid var(--border);border-radius:.8rem;padding:1rem;margin:1rem 0}
.queue,.history{list-style:none;margin:1rem 0;padding:0}.queue li,.history li{border-top:1px solid var(--border);padding:.85rem 0}
.item,.paging,.form-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.65rem;align-items:center}
.tag{display:inline-block;border-radius:1rem;background:var(--leaf);padding:.1rem .7rem;white-space:nowrap}
dl{display:grid;grid-template-columns:minmax(9rem,2fr) minmax(0,5fr);gap:.45rem 1rem;margin:0}dt{font-weight:700}
dd{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.control{display:grid;gap:.3rem;margin:.85rem 0}
button,input,textarea,select{font:inherit}select,textarea{background:var(--paper);color:var(--ink);border:1px solid var(--border);border-radius:.35rem;padding:.45rem;max-width:100%}
button{background:var(--forest);color:var(--paper);border:1px solid transparent;border-radius:.35rem;min-height:2.75rem;padding:.4rem .9rem;cursor:pointer}
:where(a,button,select,textarea):focus-visible{outline:3px solid #327b57;outline-offset:3px}.error{border-color:#bb6c58}.notice{border-color:#61896c}
@media(max-width:40rem){dl{display:block}dd{margin-bottom:.65rem}.item{align-items:flex-start;flex-direction:column;gap:.3rem}}
@media print{header,.follow-up,.paging,.skip{display:none}body,.panel{background:white}main{padding:0}.panel{break-inside:avoid}}
`;

function document(title, actor, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow"><title>${html(title)} | HOUZEY enquiries</title><link rel="stylesheet" href="/styles.css"></head>
  <body><a class="skip" href="#main">Skip to content</a><header><div><a href="/">HOUZEY enquiries</a><span>${html(actor)}</span></div></header><main id="main">${body}</main></body></html>`;
}

function option(value, label, selected) {
  return `<option value="${html(value)}"${selected === value ? ' selected' : ''}>${html(label)}</option>`;
}

export function queuePage(actor, { rows, hasMore, summary }, stage, page) {
  const list = rows.map(row => `<li><div class="item"><a href="/requests/${row.reference}"><strong>${html(row.name)}</strong> · ${html(row.reference)}</a>
    <span class="tag">${html(stages[row.stage])}</span></div><div class="muted">${html(requestTypes[row.request_type])} · ${html(leadRoles[row.role])} · ${html(row.unit_band)} units · ${html(date(row.received_at))}</div>
    <div>${row.assignee ? 'Assigned to ' + html(row.assignee) : 'Unassigned'}</div></li>`).join('');
  const stageOptions = [['open', 'Open'], ['all', 'All'], ...Object.entries(stages)].map(([key, name]) => option(key, name, stage)).join('');
  const pageLink = (number, label) => `<a href="/?stage=${html(stage)}&amp;page=${number}">${label}</a>`;
  return document('Sales queue', actor, `<h1>Sales queue</h1>
    <section class="panel" aria-label="Unassigned enquiries"><strong>${summary.unassigned} unassigned</strong><div>Oldest unassigned request · ${html(date(summary.oldest))}</div></section>
    <form method="get"><div class="form-row"><div><label for="stage">Show</label> <select name="stage" id="stage">${stageOptions}</select>
    <button type="submit">Apply</button></div></div></form><section aria-label="Enquiries">
    ${list ? `<ul class="queue">${list}</ul>` : '<p class="panel">No enquiries match this filter.</p>'}</section>
    <nav class="paging" aria-label="Queue pages">${page > 1 ? pageLink(page - 1, 'Previous page') : ''}<span>Page ${page}</span>${hasMore ? pageLink(page + 1, 'Next page') : ''}</nav>`);
}

const actionNames = Object.freeze({ received: 'Request received', claim: 'Claim for myself', assign: 'Assign', contacted: 'Record contact',
  qualified: 'Qualify', 'handed-off': 'Hand to onboarding', closed: 'Close enquiry' });

function details(entries) {
  return `<dl>${entries.map(([label, value]) => `<dt>${html(label)}</dt><dd>${html(value || '—')}</dd>`).join('')}</dl>`;
}

function actionPanel(actor, accounts, row) {
  if (['closed', 'handed-off'].includes(row.stage)) return '';
  const actions = { assigned: ['contacted', 'closed'], contacted: ['contacted', 'qualified', 'closed'],
    qualified: ['contacted', 'qualified', 'handed-off', 'closed'] };
  const allowed = [...(row.assignee ? [] : ['claim']), 'assign', ...(row.assignee === actor ? actions[row.stage] ?? [] : [])];
  const options = allowed.map(key => option(key, actionNames[key])).join('');
  const members = [...accounts.keys()].sort().map(name => option(name, name, row.assignee)).join('');
  return `<section class="panel follow-up" aria-labelledby="follow-up"><h2 id="follow-up">Follow up</h2><form method="post" action="/requests/${row.reference}">
    <input type="hidden" name="version" value="${row.version}"><div class="control"><label for="action">Action</label>
    <select id="action" name="action" required>${option('', 'Choose an action', '')}${options}</select></div>
    <div class="control"><label for="assignee">Staff member for assignment</label><select id="assignee" name="assignee">${option('', 'Choose a staff member')}${members}</select></div>
    <div class="control"><label for="note">Outcome or next action</label><textarea id="note" name="note" maxlength="500" rows="4"></textarea>
    <small class="muted">Required when recording contact, qualifying, handing to onboarding or closing.</small></div><button type="submit">Save follow-up</button></form></section>`;
}

export function detailPage(actor, accounts, detail, { error, saved } = {}) {
  const { row, history } = detail;
  const events = history.map(event => `<li><strong>${html(actionNames[event.action] ?? event.action)}</strong> · ${html(date(event.occurred_at))}
    <div>${html(event.actor)} · ${html(stages[event.stage])}${event.assignee ? ' · Assigned to ' + html(event.assignee) : ''}</div>
    ${event.note ? `<p>${html(event.note)}</p>` : ''}</li>`).join('');
  return document(row.reference, actor, `<p><a href="/">Back to sales queue</a></p><h1>${html(row.reference)}</h1>
    ${error ? `<p class="panel error" role="alert">${html(error)}</p>` : ''}${saved ? '<p class="panel notice" role="status">Follow-up saved.</p>' : ''}
    <p><span class="tag">${html(stages[row.stage])}</span></p><section class="panel" aria-labelledby="request"><h2 id="request">Request</h2>
    ${details([['Name', row.name], ['Work contact', row.contact], ['Request type', requestTypes[row.request_type]], ['Role', leadRoles[row.role]],
      ['Units', row.unit_band], ['Current process', row.process], ['Goals', row.goals], ['Entry point', row.source], ['Received', date(row.received_at)],
      ['Notice version acknowledged', row.notice_version], ['Assigned to', row.assignee], ['Next action', row.next_action]])}</section>
    ${actionPanel(actor, accounts, row)}<section class="panel" aria-labelledby="audit"><h2 id="audit">History</h2><ol class="history">${events}</ol></section>`);
}

export function errorPage(actor, message) {
  return document('Request unavailable', actor, `<h1>${html(message)}</h1><p><a href="/">Back to sales queue</a></p>`);
}

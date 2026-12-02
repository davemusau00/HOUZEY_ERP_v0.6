import { useEffect, useState } from 'react';
import { Button, Tag } from '../../components.jsx';
import { covers, roles, todayInKenya, unitName } from '../../../shared/operations.mjs';
import { dayLabel, kes, periodLabel } from '../../lib/format.mjs';
import { Enquiries, Inbox } from './communications.jsx';
import { MoneyMetrics, Panel, Reveal, Table } from './forms.jsx';
import { Repairs } from './maintenance.jsx';

const swahili = {
  'Tenant': 'Mpangaji', 'Owner': 'Mmiliki', 'Delegated owner': 'Mwakilishi wa mmiliki', 'Caretaker': 'Msimamizi wa jengo',
  'Balance': 'Salio', 'History': 'Historia', 'Help': 'Msaada', 'Overview': 'Muhtasari', 'Statements': 'Taarifa', 'Activity': 'Shughuli',
  'Today': 'Leo', 'Units': 'Vyumba', 'Repairs': 'Matengenezo', 'Messages': 'Ujumbe',
  'Rent and payments': 'Kodi na malipo', 'Verified amount due': 'Deni lililothibitishwa', 'Deposit held': 'Amana iliyohifadhiwa',
  'Credit held': 'Salio la ziada', 'Issued bills': 'Bili zilizotolewa', 'Payment instructions': 'Maelekezo ya malipo',
  'Copy instructions': 'Nakili maelekezo', 'Instructions copied.': 'Maelekezo yamenakiliwa.',
  'Collection reference': 'Kumbukumbu ya malipo', 'Your property team has not added payment instructions.': 'Timu ya jengo bado haijaweka maelekezo ya malipo.',
  'No bills have been issued.': 'Bado hakuna bili zilizotolewa.', 'No approved receipts yet.': 'Bado hakuna risiti zilizoidhinishwa.',
  'No notices yet.': 'Bado hakuna taarifa.', 'No statements have been approved.': 'Bado hakuna taarifa zilizoidhinishwa.',
  'Tenant notices': 'Taarifa kwa wapangaji', 'Month': 'Mwezi', 'Bill': 'Bili', 'Due date': 'Tarehe ya mwisho',
  'Amount': 'Kiasi', 'Pending': 'Inasubiri', 'Print bill': 'Chapisha bili', 'Print receipt': 'Chapisha risiti',
  'Print 80 mm': 'Chapisha mm 80', 'Print statement': 'Chapisha taarifa', 'Receipt': 'Risiti', 'Date': 'Tarehe', 'Channel': 'Njia ya malipo',
  'Reversed': 'Malipo yamerejeshwa', 'Bank': 'Benki', 'Payment enquiries': 'Maswali kuhusu malipo', 'Report a missing payment': 'Ripoti malipo yasiyoonekana',
  'Send for review': 'Tuma ili yakaguliwe', 'Transaction reference': 'Kumbukumbu ya muamala', 'Value date': 'Tarehe ya muamala',
  'Amount (KSh)': 'Kiasi (KSh)', 'Evidence note': 'Maelezo ya ushahidi', 'Awaiting review': 'Inasubiri ukaguzi',
  'Verified': 'Imethibitishwa', 'Unconfirmed': 'Haijathibitishwa', 'Verified receipt': 'Risiti iliyothibitishwa',
  'No payment enquiries in this view.': 'Hakuna maswali ya malipo hapa.',
  'Your repair requests': 'Maombi yako ya matengenezo', 'Assigned jobs': 'Kazi ulizopewa', 'Request a repair': 'Omba matengenezo',
  'Repair title': 'Kichwa cha ombi', 'Priority': 'Kipaumbele', 'Normal': 'Kawaida', 'Urgent': 'Dharura',
  'Describe the problem': 'Eleza tatizo', 'Submit repair request': 'Tuma ombi la matengenezo',
  'Open a job to see its work and handover history.': 'Fungua kazi uone hatua na historia yake.',
  'Show repairs': 'Onyesha matengenezo', 'Open': 'Wazi', 'Closed': 'Imefungwa', 'All': 'Zote', 'No repairs in this view.': 'Hakuna maombi ya matengenezo hapa.',
  'Reported': 'Imeripotiwa', 'Assigned': 'Imepangiwa mhusika', 'In progress': 'Inaendelea', 'Work done': 'Kazi imekamilika',
  'Start work': 'Anza kazi', 'Mark work done': 'Weka kuwa imekamilika', 'Next step': 'Hatua inayofuata', 'Work update': 'Maelezo ya kazi',
  'Update visible to the tenant': 'Ujumbe unaoonekana kwa mpangaji', 'Save repair update': 'Hifadhi taarifa ya kazi',
  'Field notes': 'Maelezo ya ukaguzi', 'Add a field note': 'Ongeza maelezo', 'Note type': 'Aina ya taarifa', 'Unit': 'Chumba',
  'Reading': 'Usomaji wa mita', 'Inspection': 'Ukaguzi', 'Handover': 'Makabidhiano', 'Observation': 'Maelezo',
  'Submit field note': 'Tuma maelezo', 'No field notes yet.': 'Bado hakuna maelezo.',
  'Saved on this device': 'Imehifadhiwa kwenye kifaa hiki', 'Drafts expire after 24 hours.': 'Rasimu huisha baada ya saa 24.',
  'Draft saved on this device.': 'Rasimu imehifadhiwa kwenye kifaa hiki.', 'Submit draft': 'Tuma rasimu', 'Discard': 'Futa',
  'Units in your work list': 'Vyumba ulivyopewa', 'No units assigned.': 'Bado hujapewa vyumba.', 'Type': 'Aina',
  'Approved property position': 'Hali ya jengo iliyothibitishwa', 'Rent collected': 'Kodi iliyokusanywa',
  'Outstanding bills': 'Bili ambazo hazijalipwa', 'Protected funds': 'Fedha zilizotengwa', 'Owner payable': 'Fedha za mmiliki',
  'Issued rent and utilities': 'Kodi na huduma zilizotozwa', 'Repairs paid': 'Matengenezo yaliyolipwa', 'Management fee': 'Ada ya usimamizi',
  'Approved statement': 'Taarifa iliyoidhinishwa', 'External remittance confirmed': 'Malipo kwa mmiliki yamehakikishwa',
  'Property activity': 'Shughuli za jengo', 'Team inbox': 'Ujumbe wa timu', 'New message': 'Ujumbe mpya',
  'Start a conversation with a colleague or the property team.': 'Anzisha mazungumzo na mwenzako au timu ya jengo.',
  'Invite a team member to start a conversation.': 'Alika mwenzako ili kuanza mazungumzo.',
  'Conversations': 'Mazungumzo', 'Unread': 'Haijasomwa', 'No conversations yet.': 'Bado hakuna mazungumzo.',
  'Choose a conversation to read and reply.': 'Chagua mazungumzo ili kusoma na kujibu.',
  'Reply': 'Jibu', 'Your reply': 'Jibu lako', 'To': 'Kwa', 'Subject': 'Kichwa', 'Message': 'Ujumbe',
  'Property team': 'Timu ya jengo', 'Send message': 'Tuma ujumbe',
  'You’re offline. Save a draft on this device and submit it after reconnecting.': 'Huna mtandao. Hifadhi rasimu kwenye kifaa hiki na uitume ukipata mtandao.',
};

export function useFieldDrafts(subject, property, demo) {
  const key = (demo ? 'houzey.demo.field.v1.' + demo.generation + '.' : 'houzey.field.v1.') + subject + '.' + property;
  const [online, setOnline] = useState(navigator.onLine);
  const [notice, setNotice] = useState('');
  const [rows, setRows] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
      return saved.filter(row => row.expires > Date.now());
    } catch { return []; }
  });
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setRows(rows => rows.filter(row => row.expires > Date.now())), 60_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(rows)); } catch {} }, [key, rows]);
  return {
    rows, online, notice,
    save(action, input) {
      const next = [...rows, { id: crypto.randomUUID(), action, input, expires: Date.now() + 86_400_000 }];
      localStorage.setItem(key, JSON.stringify(next));
      setRows(next);
      setNotice('Draft saved on this device.');
    },
    remove(id) { setRows(rows => rows.filter(row => row.id !== id)); setNotice(''); },
  };
}

function Tabs({ tabs, active, change, t }) {
  return <nav className="tabs ops-portal-tabs" aria-label={t('Overview')}>{tabs.map(tab =>
    <button type="button" key={tab} className={tab === active ? 'active' : ''} aria-current={tab === active ? 'page' : undefined} onClick={() => change(tab)}>{t(tab)}</button>
  )}</nav>;
}

function Tenant({ model, tab, send, busy, target, t, locale, print }) {
  const [copied, setCopied] = useState(false);
  const lease = model.tenancies[0];
  const term = lease?.terms.find(term => covers(term, model.demo?.businessDate ?? todayInKenya())) ?? lease?.terms.at(-1);
  const { bills, receipts, position } = model.finance;
  const instructions = (locale === 'sw' ? model.settings.instructionsSw : model.settings.instructions) || model.settings.instructions;
  const billDoc = bill => print({
    id: bill.id, title: t('Bill'), date: dayLabel(bill.issued),
    rows: [[t('Due date'), dayLabel(bill.due)], [t('Month'), periodLabel(bill.period)], [t('Amount'), bill.amount], [t('Balance'), bill.balance ?? t('Pending')]],
  });
  const receiptDoc = (receipt, thermal) => print({ id: receipt.id, title: t('Receipt'), date: dayLabel(receipt.date), thermal,
    rows: [[t('Transaction reference'), receipt.key], [t('Channel'), receipt.rail === 'bank' ? t('Bank') : 'M-PESA PayBill'], [t('Amount'), receipt.amount],
      ...(receipt.reversed ? [[t('Activity'), t('Reversed')]] : [])] });
  if (tab === 'Help') return <div className="stack">
    <Repairs model={model} target={target} send={send} busy={busy} t={t} />
    <Enquiries model={model} target={target} send={send} busy={busy} t={t} print={receiptDoc} />
  </div>;
  if (tab === 'History') return <div className="stack">
    <Panel title={t('History')}>
      <Table title={t('History')} labels={[t('Receipt'), t('Date'), t('Channel'), t('Amount'), t('Activity')]} empty={t('No approved receipts yet.')}
        rows={receipts.map(row => [row.bookId + row.id, row.id + (row.reversed ? ' · ' + t('Reversed') : ''), dayLabel(row.date),
          row.rail === 'bank' ? t('Bank') : 'M-PESA PayBill', kes(row.amount), <div className="inline"><Button icon="print" onClick={() => receiptDoc(row)}>{t('Print receipt')}</Button>
            <Button onClick={() => receiptDoc(row, true)}>{t('Print 80 mm')}</Button></div>])} />
    </Panel>
    <Panel title={t('Tenant notices')}>{model.deliveries.map(row => <Reveal key={row.id} label={row.title} id={row.id}>
      <p>{row.body}</p><small>{dayLabel(row.at)}</small></Reveal>)}
      {!model.deliveries.length && <p className="muted">{t('No notices yet.')}</p>}</Panel>
  </div>;
  return <div className="stack">
    <Panel title={t('Rent and payments')} subtitle={position ? periodLabel(position.period) : undefined}>
      <MoneyMetrics values={[[t('Verified amount due'), position?.due], [t('Deposit held'), position?.deposit], [t('Credit held'), position?.credit]]} />
    </Panel>
    <Panel title={t('Payment instructions')}>
      {instructions ? <p className="ops-preline">{instructions}</p> : <p className="muted">{t('Your property team has not added payment instructions.')}</p>}
      {term && <p>{t('Collection reference')} <strong>{term.reference}</strong></p>}
      {instructions && term && <Button icon="copy" className="pilot-copy" onClick={async () => {
        try { await navigator.clipboard.writeText(instructions + '\n' + t('Collection reference') + ' ' + term.reference); setCopied(true); }
        catch { setCopied(false); }
      }}>{t('Copy instructions')}</Button>}
      {copied && <p role="status">{t('Instructions copied.')}</p>}
    </Panel>
    <Panel title={t('Issued bills')}>
      <Table title={t('Issued bills')} labels={[t('Bill'), t('Month'), t('Due date'), t('Amount'), t('Balance'), t('Activity')]} empty={t('No bills have been issued.')}
        rows={bills.map(row => [row.bookId + row.id, row.id, periodLabel(row.period), dayLabel(row.due), kes(row.amount),
          row.balance == null ? t('Pending') : kes(row.balance), <Button icon="print" onClick={() => billDoc(row)}>{t('Print bill')}</Button>])} />
    </Panel>
  </div>;
}

function Owner({ model, tab, t, print }) {
  const { statements } = model.finance;
  const selected = statements[0];
  const values = row => [[t('Issued rent and utilities'), row.billed], [t('Rent collected'), row.collected], [t('Outstanding bills'), row.due],
    [t('Protected funds'), row.protected], [t('Repairs paid'), row.repairs], [t('Management fee'), row.fee], [t('Owner payable'), row.payable]];
  if (!selected) return <Panel title={t('Statements')}><p className="muted">{t('No statements have been approved.')}</p></Panel>;
  if (tab === 'Activity') return <Panel title={t('Property activity')}>{statements.map(row => <div key={row.bookId} className="ops-note">
    <strong>{t('Approved statement')} · {row.statementId}</strong><p>{dayLabel(row.approvedAt)}</p>
    {row.payout && <p>{t('External remittance confirmed')} · {dayLabel(row.payout.date)} · {kes(row.payout.amount)}</p>}
  </div>)}</Panel>;
  if (tab === 'Statements') return <Panel title={t('Statements')}>
    {statements.map(row => <Reveal key={row.bookId} label={periodLabel(row.period) + ' · ' + row.statementId}>
      <MoneyMetrics values={values(row)} />
      <Button className="pilot-copy" icon="print" onClick={() => print({ title: t('Approved statement'), id: row.statementId,
        date: dayLabel(row.approvedAt), rows: values(row), digest: row.digest })}>{t('Print statement')}</Button>
    </Reveal>)}
  </Panel>;
  return <Panel title={t('Approved property position')} subtitle={periodLabel(selected.period)}>
    <MoneyMetrics values={values(selected)} />
  </Panel>;
}

export function Portal({ model, busy, send, target, tab: selected, go, print }) {
  const { role } = model;
  const localeKey = (model.demo ? 'houzey.demo.locale.' + model.demo.generation + '.' : 'houzey.locale.') + model.subject + '.' + model.id;
  const [locale, setLocale] = useState(() => {
    try { return localStorage.getItem(localeKey) ?? model.tenancies[0]?.locale ?? 'en'; }
    catch { return model.tenancies[0]?.locale ?? 'en'; }
  });
  const t = value => locale === 'sw' ? swahili[value] ?? value : value;
  const tabs = role === 'tenant' ? ['Balance', 'History', 'Help'] : role === 'caretaker' ? ['Today', 'Units', 'Repairs', 'Messages'] : ['Overview', 'Statements', 'Activity'];
  const targetTab = target && (role === 'tenant' ? model.deliveries.some(row => row.id === target) ? 'History' : 'Help'
    : role === 'caretaker' && (model.threads.some(row => row.id === target) ? 'Messages' : 'Repairs'));
  const tab = tabs.includes(selected) ? selected : targetTab || tabs[0];
  const change = (tab, target) => go({ view: 'portal', scope: model.id, tab, target }, { keepStatus: true });
  return <div className="stack" lang={locale}>
    <header className="pilot-book-head">
      <div><p className="pilot-kicker">{t(roles[role])}</p><h1>{model.property}</h1></div>
      <label className="pilot-field"><span>Language / Lugha</span><select value={locale} onChange={event => {
        const next = event.target.value; setLocale(next);
        try { localStorage.setItem(localeKey, next); } catch {}
      }}><option value="en">English</option><option value="sw">Kiswahili</option></select></label>
    </header>
    <Tabs tabs={tabs} active={tab} change={change} t={t} />
    {role === 'tenant' ? <Tenant model={model} tab={tab} busy={busy} send={send} target={target} t={t} locale={locale}
      print={modelToPrint => print({ ...modelToPrint, property: model.property })} />
      : role === 'caretaker' ? <Caretaker model={model} tab={tab} busy={busy} send={send} target={target} t={t} change={change} />
        : <Owner model={model} tab={tab} t={t} print={modelToPrint => print({ ...modelToPrint, property: model.property })} />}
  </div>;
}

function Caretaker({ model, tab, busy, send, target, t, change }) {
  const drafts = useFieldDrafts(model.subject, model.id, model.demo);
  if (tab === 'Messages') return <Inbox model={model} target={target} send={send} busy={busy} t={t}
    select={(id, unread) => { change('Messages', id); if (unread) void send('thread-read', { id }); }} />;
  if (tab === 'Units') return <Panel title={t('Units in your work list')}>
    <Table labels={[t('Unit'), t('Type')]} title={t('Units')} empty={t('No units assigned.')} rows={model.units.map(row => [row.id, unitName(row), row.type || '—'])} />
  </Panel>;
  return <div className="stack">
    {!drafts.online && <p className="pilot-info" role="status">{t('You’re offline. Save a draft on this device and submit it after reconnecting.')}</p>}
    {drafts.notice && <p role="status">{t(drafts.notice)}</p>}
    {tab === 'Today' && <div className="inline"><Tag tone="blue">{t('Assigned jobs')} · {model.repairs.filter(row => row.status !== 'closed').length}</Tag>
      <Tag>{t('Units')} · {model.units.length}</Tag></div>}
    <Repairs model={model} send={send} busy={busy} target={target} t={t} drafts={drafts} />
  </div>;
}

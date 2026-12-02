import { useState } from 'react';
import { Button, Icon, TabBar, Tag } from '../../components.jsx';
import { dayLabel, kes, periodLabel, stageName } from '../../lib/format.mjs';
import { downloadCSV } from '../../lib/download.mjs';
import { Field, MoneyMetrics, Panel, PropertyPicker, Table } from './forms.jsx';

const headings = {
  today: ['Today', 'Your property portfolio and work that needs attention.'],
  billing: ['Billing', 'Review rent rolls, issue bills, and find issued documents.'],
  payments: ['Payments', 'Review payment evidence and account movements.'],
  reconciliation: ['Reconciliation', 'Read account balances and open the related book to review its evidence.'],
  deposits: ['Deposits and credits', 'Review tenant funds held separately from owner cash.'],
  'owner-finance': ['Owner accounting', 'Approved statements, owner cash, and property expenses.'],
  documents: ['Documents', 'Find bills, receipts, and approved statements.'],
  reports: ['Reports', 'Review collections, arrears, occupancy, and money held by property.'],
};

export const portfolioViews = Object.keys(headings);

export function PortfolioFilters({ model, scope, change }) {
  return <div className="ops-filter-bar">
    <PropertyPicker properties={model.properties} selected={scope} choose={value => change({ scope: value })} optional />
    <label className="pilot-field"><span>Reporting month</span><select value={model.period} onChange={event => change({ period: event.target.value })}>
      {[...new Set([model.period, ...model.periods])].sort().reverse().map(period => <option value={period} key={period}>{periodLabel(period)}</option>)}
    </select></label>
  </div>;
}

export function TaskList({ tasks, open, limit }) {
  return tasks.length ? <div className="pilot-help-list" aria-label="Open work">
    {tasks.slice(0, limit ?? tasks.length).map(task => <button type="button" className="pilot-help-option" key={task.bookId ? 'book-' + task.id : task.propertyId + task.target} onClick={() => open(task)}>
      <Icon name={task.group === 'Repairs' ? 'wrench' : 'checklist'} size={18} />
      <span><strong>{task.title ?? task.label}{task.summary ? ' · ' + task.summary : ''}</strong>
        <small>{task.property}{task.period ? ' · ' + periodLabel(task.period) : ''}{task.detail ? ' · ' + task.detail : ''}</small></span>
      <Tag dot={false} tone={task.role === 'reviewer' || task.detail === 'urgent' ? 'amber' : 'blue'}>{task.group ?? (task.role === 'reviewer' ? 'Review' : 'Month-end')}</Tag>
      <Icon name="chevronRight" size={16} />
    </button>)}
  </div> : <p className="muted">No work matches this view.</p>;
}

function Chart({ label, rows, unit = kes, onSelect }) {
  const maximum = Math.max(1, ...rows.map(row => row.value));
  return <div className="ops-chart" role="group" aria-label={label}>
    {rows.map(row => {
      const bar = <><span>{row.label}</span><span className="ops-chart-track"><span style={{ width: (Math.max(0, row.value) / maximum * 100) + '%' }} /></span>
        <strong>{unit(row.value)}</strong></>;
      return onSelect ? <button className="ops-chart-line" type="button" key={row.id ?? row.label} onClick={() => onSelect(row)}>{bar}</button>
        : <div className="ops-chart-line" key={row.id ?? row.label}>{bar}</div>;
    })}
    {!rows.length && <p className="muted">No data in this selection.</p>}
  </div>;
}

function Books({ model, openBook, section, title = 'Reporting books' }) {
  return <Panel title={title}>
    <Table title={title} labels={['Property', 'Reporting month', 'Stage', 'Action']} empty="No accessible book in this month."
      rows={model.books.map(row => [row.id, row.property, periodLabel(row.period), <Tag>{stageName[row.stage]}</Tag>,
        <Button icon="right" onClick={() => openBook(row.id, section)}>Open book</Button>])} />
  </Panel>;
}

function DocumentIndex({ model, openBook, print, billsOnly = false }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('All');
  const selected = model.documents.filter(row => (!billsOnly || row.kind === 'Bill') && (kind === 'All' || row.kind === kind) &&
    (row.id + ' ' + row.property).toLowerCase().includes(query.toLowerCase().trim()));
  const exportRows = () => downloadCSV('houzey-documents-' + model.period + '.csv', ['Document', 'Type', 'Property', 'Date', 'Amount (KES minor)', 'Book'],
    selected.map(row => [row.id, row.kind, row.property, row.date, row.amount, row.bookId]));
  return <Panel title={billsOnly ? 'Issued bills' : 'Document register'} action={<Button icon="download" onClick={exportRows} disabled={!selected.length}>Export CSV</Button>}>
    <Field label="Find by document ID or property" type="search" value={query} onChange={event => setQuery(event.target.value)} required={false} />
    {!billsOnly && <TabBar items={['All', 'Bill', 'Receipt', 'Statement']} active={kind} onChange={setKind} label="Document type" />}
    <Table title="Documents" labels={['Document', 'Property', 'Date', 'Amount', 'Open']}
      rows={selected.map(row => [row.bookId + row.id, row.id + (row.reversed ? ' · Reversed' : ''), row.property, dayLabel(row.date), kes(row.amount),
        row.print ? <div className="inline"><Button icon="print" onClick={() => print({ ...row.print, id: row.id, date: dayLabel(row.date), property: row.property })}>Print</Button>
          {row.kind === 'Receipt' && <Button onClick={() => print({ ...row.print, id: row.id, date: dayLabel(row.date), property: row.property, thermal: true })}>80 mm</Button>}</div> :
          <Button icon="document" onClick={() => openBook(row.bookId, row.kind === 'Statement' ? 'close' : 'documents', row.kind.toLowerCase() + '-' + row.id)}>Open {row.kind.toLowerCase()}</Button>])} />
  </Panel>;
}

function Reports({ model, change, openBook, go }) {
  const [tab, setTab] = useState('Collections');
  const [age, setAge] = useState('All');
  const band = days => days <= 30 ? '0–30 days' : days <= 60 ? '31–60 days' : days <= 90 ? '61–90 days' : '91+ days';
  const ageing = ['0–30 days', '31–60 days', '61–90 days', '91+ days'];
  const due = model.arrears.filter(row => age === 'All' || band(row.days) === age);
  const methods = [['bank', 'Bank'], ['paybill', 'M-PESA PayBill']].map(([rail, label]) =>
    ({ label, value: model.receipts.filter(row => row.rail === rail).reduce((sum, row) => sum + row.amount, 0) }));
  const days = new Map();
  for (const row of [...model.receipts].sort((a, b) => a.date.localeCompare(b.date))) days.set(row.date, (days.get(row.date) ?? 0) + row.rent);
  let sum = 0;
  const pace = [...days].map(([date, value]) => ({ label: dayLabel(date), value: sum += value }));
  const exportRows = () => {
    if (tab === 'Arrears') return downloadCSV('arrears-' + model.period + '.csv', ['Bill', 'Property', 'Unit', 'Due date', 'Days', 'Amount (KES minor)'],
      due.map(row => [row.id, row.property, row.unit, row.due, row.days, row.amount]));
    if (tab === 'Occupancy') return downloadCSV('occupancy-' + model.period + '.csv', ['Property', 'Occupied', 'Registered'],
      model.occupancy.map(row => [row.property, row.occupied, row.total]));
    if (tab === 'Owner position') return downloadCSV('owner-positions-' + model.period + '.csv', ['Statement', 'Property', 'Repairs', 'Fee', 'Protected', 'Available'],
      model.statements.map(row => [row.id, row.property, row.repairs, row.fee, row.protected, row.amount]));
    downloadCSV('collections-' + model.period + '.csv', ['Receipt', 'Property', 'Value date', 'Rail', 'Amount (KES minor)', 'Rent applied (KES minor)'],
      model.receipts.map(row => [row.id, row.property, row.date, row.rail, row.amount, row.rent]));
  };
  return <div className="stack">
    <div className="ops-filter-bar"><TabBar items={['Collections', 'Arrears', 'Occupancy', 'Owner position']} active={tab} onChange={setTab} label="Report" />
      <Button icon="download" onClick={exportRows}>Export this report</Button></div>
    {tab === 'Collections' && <>
      <div className="pilot-two"><Panel title="Collection pace" subtitle="Cumulative rent from approved receipts within the month."><Chart label="Collection pace" rows={pace} /></Panel>
        <Panel title="Payment methods"><Chart label="Payment methods" rows={methods} /></Panel></div>
      <Panel title="Reporting-month trend"><Chart label="Monthly rent collected" rows={model.trend.map(row => ({ period: row.period,
        label: periodLabel(row.period), value: row.collected }))} onSelect={row => change({ period: row.period })} /></Panel>
      <Panel title="Approved receipts">
        <Table title="Approved receipts" labels={['Receipt', 'Property', 'Value date', 'Rail', 'Amount']} rows={model.receipts.map(row =>
          [row.bookId + row.id, <button className="text-link" onClick={() => openBook(row.bookId, 'documents', 'receipt-' + row.id)}>{row.id}</button>,
            row.property, dayLabel(row.date), row.rail === 'bank' ? 'Bank' : 'PayBill', kes(row.amount)])} />
      </Panel>
    </>}
    {tab === 'Arrears' && <>
      <Panel title="Arrears ageing" subtitle="Select an ageing band to see the bills.">
        <Chart label="Arrears ageing by balance" rows={ageing.map(label => ({ label, value: model.arrears.filter(row => band(row.days) === label).reduce((sum, row) => sum + row.amount, 0) }))}
          onSelect={row => setAge(row.label)} />
      </Panel><Panel title={age === 'All' ? 'Outstanding bills' : age} action={<Button onClick={() => setAge('All')}>All bills</Button>}>
        <Table title="Outstanding bills" labels={['Bill', 'Property', 'Unit', 'Due date', 'Balance']} rows={due.map(row =>
          [row.bookId + row.id, <button className="text-link" onClick={() => openBook(row.bookId, 'reconciliation')}>{row.id}</button>,
            row.property, row.unit, dayLabel(row.due), kes(row.amount)])} />
      </Panel>
    </>}
    {tab === 'Occupancy' && <Panel title="Occupancy by property" subtitle="Issued registers take precedence for the selected month.">
      <Chart label="Occupancy percentage" unit={value => value + '%'} onSelect={row => row.bookId ? openBook(row.bookId, 'rent-roll') : go({ view: 'units', scope: row.propertyId })}
        rows={model.occupancy.map(row => ({ ...row, id: row.propertyId, label: row.property + ' · ' + row.occupied + '/' + row.total,
          value: Math.round(row.occupied / row.total * 100) }))} />
    </Panel>}
    {tab === 'Owner position' && <><Panel title="From rent to available funds"><Chart label="Approved owner position"
      rows={[[ 'Rent collected', model.totals.collected], ['Repairs paid', model.totals.repairs], ['Management fees', model.totals.agencyFee], ['Available', model.totals.available]]
        .map(([label, value]) => ({ label, value }))} /></Panel><Statements model={model} openBook={openBook} /></>}
  </div>;
}

function Statements({ model, openBook }) {
  return <Panel title="Approved owner and property statements">
    <Table title="Statements" labels={['Statement', 'Property', 'Protected', 'Available']} rows={model.statements.map(row =>
      [row.bookId, <button className="text-link" onClick={() => openBook(row.bookId, 'close')}>{row.id}</button>, row.property, kes(row.protected), kes(row.amount)])} />
  </Panel>;
}

export function PortfolioPage({ view, model, scope, change, go, openBook, workspace, openTask, print, children }) {
  const [title, intro] = headings[view];
  const today = view === 'today';
  const payments = ['payments', 'reconciliation', 'deposits'].includes(view);
  const totals = model.totals;
  const queue = [...(workspace?.financeTasks ?? []), ...(workspace?.tasks ?? [])].filter(row =>
    (!scope || row.propertyId === scope) && (!row.period || row.period === model.period));
  return <div className="stack">
    <header className="pilot-book-head"><div><h1>{title}</h1><p>{intro}</p></div>
      {today && <Button icon="right" tone="primary" onClick={() => go({ view: 'queue', scope, period: model.period })}>Work queue</Button>}</header>
    <PortfolioFilters model={model} scope={scope} change={change} />
    {payments && <TabBar items={['Payments', 'Reconciliation', 'Deposits']} active={view === 'reconciliation' ? 'Reconciliation' : view === 'deposits' ? 'Deposits' : 'Payments'}
      label="Payments sections" onChange={item => go({ view: item.toLowerCase(), scope, period: model.period })} />}
    {today && <>
      <MoneyMetrics values={[[ 'Issued bills', totals.billed], ['Rent applied', totals.collected], ['Outstanding', totals.due], ['Protected cash', totals.protected]]} />
      <div className="pilot-two">
        <Panel title="Needs attention" action={<Button tone="ghost" icon="right" onClick={() => go({ view: 'queue', scope, period: model.period })}>All work</Button>}>
          <TaskList tasks={queue} limit={4} open={openTask} /></Panel>
        <Panel title="Recent activity">{(workspace?.activity ?? []).filter(row => !scope || row.propertyId === scope).slice(0, 6).map(row => <div className="ops-note" key={row.propertyId + row.revision}>
          <strong>{row.summary}</strong><small>{row.property} · {dayLabel(row.at)}</small>
        </div>)}{!workspace?.activity.length && <p className="muted">Activity appears as you set up and run your properties.</p>}</Panel>
      </div><Books model={model} openBook={openBook} />
    </>}
    {view === 'billing' && <><Books model={model} title="Monthly bill runs" openBook={openBook} section="rent-roll" /><DocumentIndex model={model} openBook={openBook} print={print} billsOnly /></>}
    {view === 'documents' && <DocumentIndex model={model} openBook={openBook} print={print} />}
    {view === 'reconciliation' && <Books model={model} title="Reconciliation by month" openBook={openBook} section="reconciliation" />}
    {view === 'deposits' && <>
      <MoneyMetrics values={[[ 'Refundable deposits', totals.deposits], ['Held tenant credit', totals.credit], ['Protected cash', totals.protected]]} />
      <Books model={model} title="Held funds and external refund evidence" openBook={openBook} section="held-funds" />
    </>}
    {view === 'payments' && <><MoneyMetrics values={[[ 'Approved receipts', totals.received], ['Rent applied', totals.rent], ['Utilities applied', totals.water]]} />
      <Books model={model} title="Import and review statements" openBook={openBook} section="reconciliation" /></>}
    {view === 'owner-finance' && <><MoneyMetrics values={[[ 'Available', totals.available], ['Protected cash', totals.protected], ['Repairs paid', totals.repairs]]} />
      <Statements model={model} openBook={openBook} /></>}
    {view === 'reports' && <Reports model={model} change={change} openBook={openBook} go={go} />}
    {children}
  </div>;
}

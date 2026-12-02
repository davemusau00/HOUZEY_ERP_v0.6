import { useState } from 'react';
import { Button, Tag } from '../../components.jsx';
import { covers, moneyRoles, todayInKenya, unitName, walkRoles } from '../../../shared/operations.mjs';
import { dayLabel, kes, periodLabel } from '../../lib/format.mjs';
import { readCSVFile } from '../books/files.mjs';
import { Amount, CommandForm, Field, Note, Panel, Reveal, Select, Status, Table, unitOptions } from './forms.jsx';

function UnitForm({ unit, send, busy }) {
  return <CommandForm label={unit ? 'Save unit' : 'Add unit'} busy={busy} amounts={['rent']}
    run={input => send('unit-save', { ...input, id: unit?.id })} reset={!unit}>
    <div className="pilot-form-grid">
      <Field name="code" label="Unit code" maxLength={32} defaultValue={unit?.code} />
      <Field name="block" label="Block" maxLength={32} required={false} defaultValue={unit?.block} />
      <Field name="type" label="Unit type" maxLength={65} required={false} defaultValue={unit?.type} />
      <Amount name="rent" label="Usual monthly rent (KSh)" value={unit?.rent ?? 0} />
    </div>
  </CommandForm>;
}

export function Units({ model, send, busy, go, openBook }) {
  const [query, setQuery] = useState('');
  const edit = ['operator', 'manager'].includes(model.role);
  const date = model.demo?.businessDate ?? todayInKenya();
  const leased = new Map(model.tenancies.filter(row => row.terms.some(term => covers(term, date))).map(row => [row.unit, row]));
  const shown = model.units.filter(row => unitName(row).toLowerCase().includes(query.toLowerCase().trim()));
  return <div className="stack">
    <Panel title="Units" subtitle="Building and unit register" action={<Button tone="ghost" icon="users" onClick={() => go({ view: 'tenants', scope: model.id })}>Tenancies</Button>}>
      <Field label="Find a unit" type="search" value={query} onChange={event => setQuery(event.target.value)} required={false} />
      <Table labels={['Unit', 'Type', 'Occupancy', 'Usual rent', 'Details']} title="Unit directory" linkRows empty="Add a unit or import an issued rent roll."
        rows={shown.map(unit => [unit.id, unitName(unit), unit.type || '—', leased.has(unit.id) ? <Tag tone="green">Occupied</Tag> : <Tag>Vacant</Tag>,
          kes(unit.rent), edit ? <Reveal label="Edit unit"><UnitForm unit={unit} send={send} busy={busy} /></Reveal> : '—'])} />
      {edit && <Reveal label="Add a unit"><UnitForm send={send} busy={busy} /></Reveal>}
    </Panel>
    {edit && <Panel title="Import units and tenancies" subtitle="Import verified source IDs to link the register with issued books.">
      {model.filed && <div className="inline">
        <Button icon="download" disabled={busy} onClick={() => send('import-register', {})}>Import filed register</Button>
        {model.role === 'operator' && <Button tone="ghost" icon="right" onClick={() => openBook(model.filed.bookId)}>{periodLabel(model.filed.period)} source book</Button>}
      </div>}
      <Reveal label="Import a rent-roll CSV"><CommandForm label="Import register" busy={busy} run={input => send('import-register', input)}
        read={async (input, form) => ({ period: input.period, csv: (await readCSVFile(form.get('file'))).csv })}>
        <Field name="period" label="Reporting month covered" type="month" min="2000-01" max="2099-12" />
        <Field name="file" label="Canonical rent-roll CSV" type="file" accept=".csv,text/csv" />
      </CommandForm></Reveal>
    </Panel>}
  </div>;
}

function Terms({ term }) {
  return <div className="pilot-form-grid">
    <Field name="start" label={term ? 'Renewal start date' : 'Lease start date'} type="date" defaultValue={term?.end ?? ''} />
    <Field name="end" label="End date (exclusive)" type="date" required={false} />
    <Field name="reference" label="Collection reference" maxLength={80} defaultValue={term?.reference} />
    <Field name="dueDay" label="Due day" type="number" min="1" max="28" defaultValue={term?.dueDay ?? 5} />
    <Amount name="rent" label="Monthly rent (KSh)" value={term?.rent} />
    <Amount name="water" label="Fixed utility (KSh)" value={term?.water ?? 0} />
    <Amount name="deposit" label="Required deposit (KSh)" value={term?.deposit ?? 0} />
  </div>;
}

function TenancyCard({ lease, model, send, busy, target }) {
  const term = lease.terms.at(-1);
  const unit = model.units.find(row => row.id === lease.unit);
  const editing = walkRoles.includes(model.role);
  const current = lease.terms.some(row => covers(row, model.demo?.businessDate ?? todayInKenya()));
  return <details id={lease.id} className="pilot-disclosure ops-record" open={target === lease.id || undefined}>
    <summary><span><strong>{lease.name}</strong> · {unit ? unitName(unit) : 'Unit'} · {term.reference}</span>
      <Status state={current ? 'approved' : lease.movedOut ? 'closed' : 'draft'} label={current ? 'Active' : lease.movedOut ? 'Moved out' : 'Scheduled or ended'} /></summary>
    <div className="stack-tight">
      {lease.contact && <p className="muted">Verified contact record {lease.contact}</p>}
      <Table title="Lease history" labels={['From', 'Until', 'Rent', 'Utility', 'Collection reference']}
        rows={lease.terms.map(row => [row.start, dayLabel(row.start), row.end ? dayLabel(row.end) : 'Open term', kes(row.rent), kes(row.water), row.reference])} />
      {lease.movedOut && <div className="pilot-info">
        <strong>Move-out on {dayLabel(lease.movedOut.date)}</strong><p>{lease.movedOut.note}</p>
        {lease.movedOut.financeReviewed && <p>Finance reviewed · {lease.movedOut.financeReviewed.note}</p>}
      </div>}
      {editing && !lease.movedOut && <>
        <Reveal label="Record a lease renewal"><CommandForm label="Save renewal" busy={busy} amounts={['rent', 'water', 'deposit']} numbers={['dueDay']}
          run={input => send('lease-renew', { ...input, id: lease.id })}><Terms term={term} /></CommandForm></Reveal>
        <Reveal label="Review move-out"><CommandForm label="Confirm move-out" busy={busy} run={input => send('lease-move-out', { ...input, id: lease.id })}>
          <Field name="date" label="Move-out date" type="date" /><Note label="Handover note" />
        </CommandForm></Reveal>
      </>}
      {lease.movedOut && !lease.movedOut.financeReviewed && moneyRoles.includes(model.role) &&
        <Reveal label="Review outstanding rent and deposits"><CommandForm label="Save finance review" busy={busy}
          run={input => send('move-out-review', { ...input, id: lease.id })}><Note label="Balance and refund decision" /></CommandForm></Reveal>}
    </div>
  </details>;
}

export function Tenancies({ model, send, busy, target, go }) {
  const [query, setQuery] = useState('');
  const [onlyActive, setOnlyActive] = useState(false);
  const shown = model.tenancies.filter(lease => (!onlyActive || lease.terms.some(term => covers(term, model.demo?.businessDate ?? todayInKenya()))) &&
    [lease.name, ...lease.terms.map(term => term.reference), unitName(model.units.find(row => row.id === lease.unit) ?? {})]
      .some(text => text.toLowerCase().includes(query.toLowerCase().trim())));
  return <Panel title="Tenancy register" subtitle="Lease dates, collection references and move-out decisions." action={<Button icon="buildings" onClick={() => go({ view: 'units', scope: model.id })}>Units</Button>}>
    {walkRoles.includes(model.role) && <Reveal label="Add a tenancy" id="new-tenancy">
      {model.units.length ? <CommandForm label="Save tenancy" busy={busy} amounts={['rent', 'water', 'deposit']} numbers={['dueDay']}
        run={input => send('lease-create', input)}>
        <div className="pilot-form-grid"><Select name="unit" label="Unit" items={unitOptions(model.units)} />
          <Field name="name" label="Tenant name or alias" maxLength={90} />
          <Field name="contact" label="Verified contact record reference" maxLength={128} />
          <Select name="locale" label="Preferred language" defaultValue="en" placeholder={null} items={[['en', 'English'], ['sw', 'Kiswahili']]} /></div>
        <Terms />
      </CommandForm> : <p>Add a unit before recording its tenancy.</p>}
    </Reveal>}
    <div className="ops-filters"><Field label="Find a tenant, unit or reference" value={query} onChange={event => setQuery(event.target.value)} required={false} type="search" />
      <label className="pilot-check"><input type="checkbox" checked={onlyActive} onChange={event => setOnlyActive(event.target.checked)} />Active tenancies only</label></div>
    {shown.length ? shown.map(lease => <TenancyCard key={lease.id} lease={lease} model={model} send={send} busy={busy} target={target} />)
      : <p className="muted">No tenancies match this view.</p>}
  </Panel>;
}

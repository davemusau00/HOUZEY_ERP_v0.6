import { useState } from 'react';
import { Button, Icon, SectionHeading, Tag } from '../components.jsx';
import { dayLabel, kes, operatorName, periodLabel, stageName } from '../lib/format.mjs';
import { EvidenceLink, Field } from './books/BookForms.jsx';
import { minor } from './books/files.mjs';

export function PropertyList({ properties, open, add, extra = [], openOperations }) {
  return <div className="stack">
    <header className="pilot-book-head">
      <div><h1>Properties</h1><p>Open a property to see its unit register and reporting books.</p></div>
      <Button tone="primary" icon="plus" onClick={add}>Add property</Button>
    </header>
    {(properties.length || extra.length) ? <div className="property-grid">
      {properties.map(property => <button type="button" className="card property-link" onClick={() => open(property.id)} key={property.id}>
        <div className="property-link-top"><span className="pilot-book-icon"><Icon name="buildings" size={18} /></span>
          <Tag tone={property.role === 'owner' ? 'green' : 'blue'} dot={false}>{operatorName(property.config.mode)}</Tag></div>
        <div><h2>{property.config.property}</h2><p>{property.config.propertyCode} · {property.config.operator}</p></div>
        <div className="property-link-bottom"><span>{property.latestPeriod ? periodLabel(property.latestPeriod) : 'Ready for first book'}</span>
          <span>{property.bookCount} {property.bookCount === 1 ? 'book' : 'books'}</span><Icon name="chevronRight" size={16} /></div>
      </button>)}
      {extra.map(property => <button type="button" className="card property-link" key={property.id} onClick={() => openOperations(property.id)}>
        <div className="property-link-top"><span className="pilot-book-icon"><Icon name="buildings" size={18} /></span></div>
        <h2>{property.name}</h2><div className="property-link-bottom"><span>Open register</span><Icon name="chevronRight" size={16} /></div>
      </button>)}
    </div> : <div className="card card-pad stack empty-panel">
      <span className="pilot-book-icon"><Icon name="buildings" size={18} /></span>
      <div><h2>No properties yet</h2><p>Set up your first property to start its rent and reconciliation workflow.</p></div>
      <Button icon="plus" className="pilot-copy" onClick={add}>Add your first property</Button>
    </div>}
  </div>;
}

export function PropertyForm({ property, busy, save, cancel, help }) {
  const config = property?.config ?? {};
  const [mode, setMode] = useState(config.mode ?? 'owner_managed');
  const [error, setError] = useState('');
  return <section className="card card-pad stack" id="pilot-property-setup" tabIndex={-1}>
    <div className="pilot-section-heading"><SectionHeading title={property ? 'Edit property setup' : 'Add property'}
      subtitle="Set the operating authority and collection accounts for this property." />
      <Button icon="help" tone="ghost" onClick={() => help('set-up-book', 'property-setup')}>Setup guide</Button></div>
    <form className="stack" onSubmit={event => {
      event.preventDefault();
      const { fee, ...input } = Object.fromEntries(new FormData(event.currentTarget));
      try {
        setError('');
        void save({ ...input, feeBps: mode === 'agency_managed' ? minor(fee) : 0 });
      } catch (failure) { setError(failure.message); }
    }}>
      <div className="pilot-form-grid">
        <Field name="property" label="Property name" maxLength={128} defaultValue={config.property} />
        <Field name="propertyCode" label="Property code in the rent roll" maxLength={32} defaultValue={config.propertyCode} />
        <label className="pilot-field"><span>Operating mode</span><select name="mode" value={mode} onChange={event => setMode(event.target.value)}>
          <option value="owner_managed">Owner-operated</option><option value="agency_managed">Agency-managed</option>
        </select></label>
        <Field name="operator" label="Operating entity" maxLength={128} defaultValue={config.operator} />
        <Field name="owner" label="Owner or beneficiary" maxLength={128} defaultValue={config.owner} />
        <Field name="mandate" label="Mandate or operating authority reference" maxLength={128} defaultValue={config.mandate} />
        <Field name="bankAlias" label="Bank account alias" maxLength={80} defaultValue={config.bankAlias} />
        <Field name="paybillAlias" label="PayBill account alias" maxLength={80} defaultValue={config.paybillAlias} />
        {mode === 'agency_managed' && <Field name="fee" label="Management fee (%)" type="number" min="0" max="100" step="0.01"
          defaultValue={(config.feeBps ?? 0) / 100} />}
      </div>
      {error && <p role="alert" className="pilot-error">{error}</p>}
      <div className="inline"><Button icon="check" tone="primary" type="submit" disabled={busy}>{property ? 'Save setup' : 'Save property'}</Button>
        <Button tone="ghost" onClick={cancel} disabled={busy}>Cancel</Button></div>
    </form>
  </section>;
}

export function BookList({ books, open }) {
  return <div className="pilot-books" aria-label="Property books">
    {books.map(book => <button type="button" className="pilot-book-link" onClick={() => open(book.id)} key={book.id}>
      <span className="pilot-book-icon"><Icon name="calendar" size={18} /></span>
      <span><strong>{periodLabel(book.period)}</strong><small>{book.property} · {book.role === 'reviewer' ? 'Finance reviewer' : book.role === 'maker' ? 'Finance preparer' : operatorName(book.mode)}</small></span>
      <span className="pilot-list-state">{stageName[book.stage]}</span><Icon name="chevronRight" size={16} />
    </button>)}
  </div>;
}

function UnitRegister({ register, open }) {
  if (!register) return <section className="card card-pad stack">
    <SectionHeading title="Unit and tenancy register" subtitle="The first issued rent roll populates this register." />
  </section>;
  return <section className="card card-pad stack">
    <div className="pilot-section-heading"><SectionHeading title="Unit and tenancy register" subtitle={periodLabel(register.period) + ' · Issued rent roll'} />
      <Button icon="right" onClick={() => open(register.bookId)}>Open source book</Button></div>
    <div className="pilot-table-wrap" role="region" aria-label="Issued unit and tenancy register" tabIndex={0}>
      <table className="pilot-table"><thead><tr>{['Unit', 'Tenancy', 'Collection reference', 'Status', 'Lease dates', 'Rent', 'Utility'].map(label =>
        <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>
        {register.units.map(unit => <tr key={unit.id}>
          <th scope="row">{[unit.block, unit.code].filter(Boolean).join(' / ')}</th>
          <td>{unit.name ?? '—'}</td><td>{unit.reference ?? '—'}</td>
          <td><Tag tone={unit.status === 'occupied' ? 'green' : 'neutral'}>{unit.status === 'occupied' ? 'Occupied' : 'Vacant'}</Tag></td>
          <td>{unit.leaseStart ? dayLabel(unit.leaseStart) + ' – ' + dayLabel(unit.leaseEnd) : '—'}</td>
          <td>{kes(unit.rent)}</td><td>{unit.water == null ? '—' : kes(unit.water)}</td>
        </tr>)}
      </tbody></table>
    </div>
    <EvidenceLink book={{ id: register.bookId }} file={register.file}>Original rent roll</EvidenceLink>
  </section>;
}

export function PropertyView({ property, openBook, openFirst, startEditing, busy, help, manage }) {
  const { config, books, register } = property;
  const first = !books.length && property.role === 'owner';
  return <div className="stack">
    <header className="pilot-book-head">
      <div><p className="pilot-kicker">{config.propertyCode} · {operatorName(config.mode)}</p><h1>{config.property}</h1><p>{config.operator} · {config.owner}</p></div>
      <div className="inline">{manage && <Button tone="primary" icon="buildings" onClick={manage}>Manage units and tenancies</Button>}
        <Tag tone="blue">{property.role === 'owner' ? 'Property operator' : property.role === 'maker' ? 'Finance preparer' : 'Finance reviewer'}</Tag></div>
    </header>
    <section className="card card-pad stack">
      <div className="pilot-section-heading"><SectionHeading title="Operating setup" />
        {first && <Button tone="ghost" onClick={startEditing} disabled={busy}>Edit setup</Button>}</div>
      <dl className="property-facts">
        <div><dt>Authority</dt><dd>{config.mandate}</dd></div><div><dt>Bank alias</dt><dd>{config.bankAlias}</dd></div>
        <div><dt>PayBill alias</dt><dd>{config.paybillAlias}</dd></div>
        {config.mode === 'agency_managed' && <div><dt>Management fee</dt><dd>{config.feeBps / 100}%</dd></div>}
      </dl>
    </section>
    <section className="card card-pad stack" id="pilot-first-book" tabIndex={-1}>
      <div className="pilot-section-heading"><SectionHeading title="Reporting books" />
        {first && <Button icon="help" tone="ghost" onClick={() => help('set-up-book', 'first-book')}>Setup guide</Button>}</div>
      {first ? <form className="stack-tight" onSubmit={event => {
        event.preventDefault();
        const period = new FormData(event.currentTarget).get('period');
        void openFirst({ period, version: property.version });
      }}>
        <p className="muted">Open the first reporting month from verified zero balances.</p>
        <div className="pilot-inline-form"><Field name="period" label="Reporting month" type="month" min="2000-01" max="2099-12" />
          <Button type="submit" icon="plus" tone="primary" disabled={busy}>Open first book</Button></div>
      </form> : <BookList books={books} open={openBook} />}
    </section>
    <UnitRegister register={register} open={openBook} />
  </div>;
}

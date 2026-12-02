import { useEffect } from 'react';
import { Button, Tag } from '../../components.jsx';
import { roles, staffRoles } from '../../../shared/operations.mjs';
import { AccessSettings, Enquiries, Messages } from './communications.jsx';
import { Expenses } from './expenses.jsx';
import { Panel, PropertyPicker } from './forms.jsx';
import { Repairs } from './maintenance.jsx';
import { Portal } from './portal.jsx';
import { Tenancies, Units } from './register.jsx';

const allowed = {
  units: staffRoles,
  tenants: staffRoles,
  repairs: ['operator', 'manager', 'desk'],
  messages: staffRoles,
  settings: ['operator'],
  portal: ['tenant', 'owner', 'delegate', 'caretaker'],
  payments: ['operator', 'finance', 'desk'],
  'owner-finance': ['operator', 'finance', 'manager'],
};

const guideFor = { units: 'manage-tenancies', tenants: 'manage-tenancies', settings: 'property-access',
  repairs: 'repair-handoff', messages: 'team-inbox', payments: 'resolve-payment-enquiry', 'owner-finance': 'approve-expense' };

export const operationalViews = Object.keys(allowed).filter(view => !['payments', 'owner-finance'].includes(view));
export const operationalProperties = (workspace, view) => (workspace?.properties ?? []).filter(row => allowed[view]?.includes(row.role));

export default function OperationsPage({ route, model, properties, go, openBook, send, busy, print, help }) {
  const { view, target } = route;
  useEffect(() => {
    if (!model || !target) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(target);
      if (!element) return;
      const disclosure = element.closest('details');
      if (disclosure) disclosure.open = true;
      element.scrollIntoView({ block: 'nearest' });
      (element.querySelector('summary') ?? element).focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [model?.id, view, target, route.tab]);
  if (properties.length === 0) {
    if (view === 'payments' || view === 'owner-finance') return null;
    return <Panel title={view === 'portal' ? 'Property portal' : 'Property workspace'}>
      <p className="muted">This account has no matching property access. Ask the property operator to activate the relevant access.</p>
    </Panel>;
  }
  const selected = properties.some(row => row.id === route.scope) ? route.scope : properties[0]?.id;
  const content = model && allowed[view].includes(model.role);
  const financial = view === 'payments' || view === 'owner-finance';
  const props = { model, target, send, busy, go, openBook };
  return <div className="stack" id={'pilot-ops-' + view} tabIndex={-1}>
    {!financial && <div className="ops-filter-bar">
      <PropertyPicker properties={properties} selected={model?.id ?? selected} choose={scope => go({ view, scope })} />
      {model && view !== 'portal' && <Tag tone="blue" dot={false}>{roles[model.role]}</Tag>}
    </div>}
    {financial && properties.length > 1 && <PropertyPicker properties={properties} selected={model?.id ?? selected}
      choose={scope => go({ ...route, scope, target: null })} />}
    {content && guideFor[view] && <Button className="pilot-copy" tone="ghost" icon="help"
      onClick={() => help(guideFor[view], 'ops-' + view)}>Open workflow guide</Button>}
    {!content && route.scope && !properties.some(row => row.id === route.scope) &&
      <p className="muted">This property workspace is unavailable to your account.</p>}
    {content && view === 'units' && <Units {...props} />}
    {content && view === 'tenants' && <Tenancies {...props} />}
    {content && view === 'repairs' && <Repairs {...props} />}
    {content && view === 'messages' && <Messages key={model.id + ':' + (model.deliveries.some(row => row.id === target) ? 'notices' : 'inbox')} {...props} />}
    {content && view === 'settings' && <AccessSettings {...props} />}
    {content && view === 'payments' && <Enquiries {...props} />}
    {content && view === 'owner-finance' && <Expenses {...props} />}
    {content && view === 'portal' && <Portal key={model.id} {...props} tab={route.tab} print={print} />}
  </div>;
}

import { useEffect, useRef, useState } from 'react';
import { learningStatus, orientation } from '../shared/help-content.mjs';
import { flushSync } from 'react-dom';
import { Brand, Button, Icon, Modal } from './components.jsx';
import BookView from './features/books/BookView.jsx';
import { GettingStarted, HelpCenter, OrientationDialog, showSection, TourCard } from './features/books/HelpCenter.jsx';
import SearchDialog from './features/books/SearchDialog.jsx';
import { BookList, PropertyForm, PropertyList, PropertyView } from './features/properties.jsx';
import OperationsPage, { operationalProperties, operationalViews } from './features/operations/OperationsPage.jsx';
import { Notifications } from './features/operations/communications.jsx';
import { MoneyMetrics, Panel } from './features/operations/forms.jsx';
import { PortfolioPage, portfolioViews } from './features/operations/portfolio.jsx';
import { UnifiedQueue } from './features/work-queue.jsx';
import { request, sendJSON } from './lib/api.mjs';
import { useResource } from './lib/useResource.js';
import './features/books/books.css';
import './features/books/help.css';
import './features/operations/operations.css';

const navigation = [
  ['Workspace', [['today', 'Today', 'overview'], ['queue', 'Work queue', 'checklist'], ['properties', 'Properties', 'buildings'], ['tenants', 'Tenants', 'users']]],
  ['Finance', [['books', 'Property books', 'calendar'], ['billing', 'Billing', 'receipt'], ['payments', 'Payments', 'wallet'],
    ['owner-finance', 'Owner accounting', 'bank'], ['reports', 'Reports', 'chart']]],
  ['Operations', [['repairs', 'Repairs', 'wrench'], ['documents', 'Documents', 'folder'], ['messages', 'Messages', 'message'], ['settings', 'Settings', 'settings']]],
];
const views = ['books', 'queue', 'add', ...portfolioViews, ...operationalViews];
const bookPath = id => '/books/' + encodeURIComponent(id);
const propertyPath = id => '/properties/' + encodeURIComponent(id);
const operationsPath = id => propertyPath(id) + '/operations';

function locationRoute() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('book')) return { view: 'book', id: params.get('book'), section: params.get('section'), target: params.get('target') };
  if (params.get('property')) return { view: params.get('edit') === '1' ? 'edit' : 'property', id: params.get('property') };
  const view = params.get('view');
  return { view: views.includes(view) ? view : 'today', scope: params.get('scope'), period: params.get('period'), target: params.get('target'), tab: params.get('tab') };
}

function routePath(route) {
  if (portfolioViews.includes(route.view)) {
    const query = new URLSearchParams();
    if (route.scope) query.set('property', route.scope);
    if (route.period) query.set('period', route.period);
    return '/portfolio' + (query.size ? '?' + query : '');
  }
  switch (route.view) {
    case 'book': return bookPath(route.id);
    case 'edit':
    case 'property': return propertyPath(route.id);
    case 'books': return '/books';
    case 'queue': return '/work-queue';
    case 'properties': return '/properties';
    default: return null;
  }
}

function routeURL({ view, id, scope, period, target, tab, section }) {
  const params = new URLSearchParams();
  if (view === 'book') {
    params.set('book', id);
    if (section) params.set('section', section);
  } else if (view === 'property' || view === 'edit') {
    params.set('property', id);
    if (view === 'edit') params.set('edit', '1');
  } else if (view !== 'today') params.set('view', view);
  if (scope) params.set('scope', scope);
  if (period) params.set('period', period);
  if (target) params.set('target', target);
  if (tab) params.set('tab', tab);
  return params.size ? '/?' + params : '/';
}

function WorkspaceNav({ view, workspace, go, busy }) {
  if (!workspace) return <div />;
  const active = view === 'book' ? 'books' : ['property', 'edit', 'add', 'units'].includes(view) ? 'properties'
    : ['reconciliation', 'deposits'].includes(view) ? 'payments' : view;
  const portal = operationalProperties(workspace, 'portal').length > 0;
  const canSee = key => !operationalViews.includes(key) || operationalProperties(workspace, key).length > 0;
  const groups = workspace.staff ? navigation : [];
  const display = portal ? [...groups, ['Portals', [['portal', 'Property portal', 'users']]]] : groups;
  return <nav className="workspace-nav" aria-label="Workspace">
    {display.map(([label, items]) => {
      const visible = items.filter(([key]) => canSee(key));
      return visible.length > 0 && <div className="ops-nav-group" key={label}><span>{label}</span>
        {visible.map(([key, name, icon]) => <button type="button" key={key} aria-current={active === key ? 'page' : undefined}
          disabled={busy} onClick={() => go({ view: key })}><Icon name={icon} size={18} />{name}</button>)}</div>;
    })}
  </nav>;
}

function AccountPanel({ account }) {
  const [notice, setNotice] = useState('');
  return <section className="card card-pad stack-tight">
    <h2>My HOUZEY account</h2><p className="muted">Give this ID to your property operator when they set up your access.</p>
    <code className="wrap-anywhere">{account.id}</code>
    <Button className="pilot-copy" icon="copy" onClick={async () => {
      try { await navigator.clipboard.writeText(account.id); setNotice('Account ID copied.'); }
      catch { setNotice('Select the account ID to copy it.'); }
    }}>Copy account ID</Button>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export default function App({ demo }) {
  const demoMode = Boolean(demo);
  const [route, setRoute] = useState(locationRoute);
  const [sessionRevision, setSessionRevision] = useState(0);
  const [revision, setRevision] = useState(0);
  const [workspaceRevision, setWorkspaceRevision] = useState(0);
  const [documentToPrint, setDocumentToPrint] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const [status, setStatus] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [focus, setFocus] = useState(null);
  const [tour, setTour] = useState(null);
  const [savedProgress, setSavedProgress] = useState([]);
  const [learningRevision, setLearningRevision] = useState(0);
  const pending = useRef(null);
  const inFlight = useRef(false);
  const helpButton = useRef(null);

  const session = useResource('/session', sessionRevision);
  const account = session.value;
  const desk = useResource(account ? '/workspace' : null, workspaceRevision + revision, { retain: true });
  const workspace = desk.value;
  const staffRoute = !workspace?.staff && route.view === 'today' && operationalProperties(workspace, 'portal').length > 0 ? { view: 'portal' } : route;
  const isPortfolio = portfolioViews.includes(staffRoute.view);
  const operationProperties = operationalProperties(workspace, staffRoute.view);
  const picked = staffRoute.scope ? operationProperties.find(row => row.id === staffRoute.scope) : operationProperties[0];
  const operation = useResource(account && picked ? operationsPath(picked.id) : null, workspaceRevision + revision, { retain: true });
  const page = useResource(account ? routePath(staffRoute) : null, revision, { retain: isPortfolio || route.view === 'queue' });
  const portalModel = operation.value && { ...operation.value, subject: account.id, demo };
  const learning = useResource(account ? '/learning' : null, learningRevision);
  const progress = [...(learning.value ?? []).filter(row => !savedProgress.some(saved => saved.key === row.key)), ...savedProgress];
  const intro = learningStatus(progress, orientation);
  const book = route.view === 'book' ? page.value : null;
  const error = failure || page.error || session.error || operation.error || desk.error;

  useEffect(() => {
    const restore = () => {
      const next = locationRoute();
      setRoute(next);
      setStatus('');
      setFailure(null);
      setDialog(null);
      setFocus(next.view === 'book' && next.section ? { bookId: next.id, section: next.section, record: next.target } : null);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  useEffect(() => {
    if (!account) return;
    const update = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) setWorkspaceRevision(value => value + 1);
    };
    const timer = setInterval(update, 20_000);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, [account?.id]);

  useEffect(() => {
    // In the public practice workspace the scenario guide is part of the first view.
    // Keep deep-link focus for the signed-in app, but do not scroll past that guide on entry.
    if (demoMode) return;
    const initial = locationRoute();
    if (initial.view === 'book' && initial.section) setFocus({ bookId: initial.id, section: initial.section, record: initial.target });
  }, [demoMode]);

  useEffect(() => {
    if (!focus || dialog || focus.bookId && focus.bookId !== book?.id) return;
    const frame = requestAnimationFrame(() => {
      if (focus.procedure) setDialog({ kind: 'help', view: 'procedures', record: focus.procedure });
      else if (focus.section) showSection(focus.section, focus.record);
      else helpButton.current?.focus();
      setFocus(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [focus, dialog, book?.id]);

  function go(next, { keepStatus = false, target = null } = {}) {
    const url = routeURL(next);
    if (location.pathname + location.search !== url) window.history.pushState(null, '', url);
    setRoute(next);
    setFailure(null);
    if (!keepStatus) setStatus('');
    setDialog(null);
    setFocus(target);
    setDocumentToPrint(null);
  }

  const refresh = () => {
    setFailure(null);
    setWorkspaceRevision(value => value + 1);
    if (session.error) setSessionRevision(value => value + 1);
    else setRevision(value => value + 1);
  };
  const openBook = (id, section, record) => go({ view: 'book', id, section, target: record },
    { target: section ? { bookId: id, section, record } : null });
  const openTask = task => {
    if (task.bookId) go({ view: 'book', id: task.bookId, section: task.section }, {
      target: { bookId: task.bookId, section: task.section, procedure: task.kind === 'procedure' ? task.id : null },
    });
    else go({ view: task.view, scope: task.propertyId, target: task.target });
  };
  const openProperty = id => go({ view: 'property', id });
  const help = (id, section) => setDialog({ kind: 'help', id, section });
  const closeDialog = () => setDialog(null);
  const orientationDialog = () => setDialog({ kind: 'orientation' });

  async function saveLearning(item, action, position) {
    const saved = await sendJSON('/learning', { key: item.id, version: item.version, action, position });
    setSavedProgress(rows => [...rows.filter(row => row.key !== saved.key), saved]);
    return saved;
  }

  async function submit(path, input, complete, method = 'POST') {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setStatus('');
    setFailure(null);
    const signature = method + path + JSON.stringify(input);
    const sourceURL = location.href;
    if (pending.current?.signature !== signature) pending.current = { signature, key: crypto.randomUUID() };
    try {
      const result = await sendJSON(path, input, { method, key: pending.current.key });
      pending.current = null;
      if (location.href === sourceURL) complete(result);
      else setRevision(value => value + 1);
      demo?.refreshProgress();
      return true;
    } catch (error) {
      if (error.status && error.status < 500) pending.current = null;
      if (location.href === sourceURL) setFailure(error);
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function showBook(result) {
    go({ view: 'book', id: result.id }, { keepStatus: true });
    setStatus(result.audit[0]?.summary ?? 'Book updated.');
    setRevision(value => value + 1);
  }

  const send = (command, input = {}) => submit(bookPath(book.id) + '/commands/' + command, { version: book.version, input }, showBook);
  const saveProperty = input => {
    const editing = route.view === 'edit';
    return submit(editing ? propertyPath(route.id) : '/properties', editing ? { version: page.value.version, input } : input, next => {
      go({ view: 'property', id: next.id }, { keepStatus: true });
      setStatus('Property setup saved.');
      setRevision(value => value + 1);
    }, editing ? 'PUT' : 'POST');
  };
  async function submitOperation(id, version, action, input = {}, done) {
    let output;
    await submit(operationsPath(id) + '/' + action, { version, input }, result => {
      output = result;
      if (!['thread-read', 'alert-read'].includes(action)) setStatus(result.summary);
      setRevision(value => value + 1);
      done?.(result);
    });
    return output;
  }

  const sendOperation = (action, input) => submitOperation(portalModel.id, portalModel.version, action, input);
  const print = model => {
    flushSync(() => setDocumentToPrint(model));
    window.print();
  };
  const operationPage = <OperationsPage route={staffRoute} model={portalModel} properties={operationProperties} go={go}
    openBook={openBook} send={sendOperation} busy={busy} print={print} help={help} />;
  const openAlert = item => {
    if (item.task) {
      if (item.read) openTask(item.task);
      else void submit('/work-queue/seen', { id: item.id }, () => {
        setWorkspaceRevision(value => value + 1);
        openTask(item.task);
      });
      return;
    }
    const field = workspace.properties.some(row => row.id === item.propertyId && row.role === 'caretaker');
    const view = field ? 'portal' : item.view === 'inbox' ? 'messages' : item.view;
    const jump = () => go({ view, scope: item.propertyId, target: item.target });
    if (item.read) jump();
    else void submitOperation(item.propertyId, item.version, 'alert-read', { id: item.id }, jump);
  };
  const unread = workspace?.alerts.filter(alert => !alert.read).length ?? 0;
  const changeFilters = changes => go({ ...staffRoute, ...changes, target: null });
  const queueProperties = new Map((workspace?.properties ?? []).map(row => [row.id, row]));
  if (route.view === 'queue') for (const row of page.value ?? []) queueProperties.set(row.propertyId, { id: row.propertyId, name: row.property });
  const extraProperties = route.view === 'properties' && page.value
    ? workspace?.properties.filter(row => ['manager', 'finance', 'desk'].includes(row.role) && !page.value.some(property => property.id === row.id)) ?? [] : [];
  const quick = [
    ['Add property', { view: 'add' }, workspace?.staff && !demo],
    ['Add a tenancy', { view: 'tenants', target: 'new-tenancy' }, !demo && operationalProperties(workspace, 'tenants').some(row => ['operator', 'manager', 'desk'].includes(row.role))],
    ['Request a repair', { view: 'repairs', target: 'new-repair' }, operationalProperties(workspace, 'repairs').length],
    ['Record payment evidence', { view: 'payments', target: 'new-payment' }, operationalProperties(workspace, 'payments').length],
  ];
  const recommend = book?.role === 'reviewer' ? 'reviewer-tour' : book?.config.mode === 'agency_managed' ? 'agency-tour' : 'owner-tour';

  return <div className={'pilot-app' + (tour ? ' pilot-tour-active' : '')}>
    <a className="skip-link" href="#pilot-main">Skip to content</a>
    <header className="pilot-top"><div className="pilot-top-inner">
      <a className="pilot-brand" href="/" aria-label="HOUZEY ERP home"><Brand /></a>
      {account && <div className="pilot-top-actions">
        {workspace?.staff && <Button className="pilot-tool-button" tone="ghost" icon="search" aria-label="Search workspace" onClick={() => setDialog({ kind: 'search' })}><span className="pilot-toolbar-label">Search</span></Button>}
        {quick.some(row => row[2]) && <Button className="pilot-tool-button ops-quick-button" tone="ghost" icon="plus" aria-label="Quick actions"
          onClick={() => setDialog({ kind: 'quick' })} />}
        <Button className="pilot-tool-button ops-bell" tone="ghost" icon="bell" aria-label={unread ? unread + ' unread notifications' : 'Notifications'} onClick={() => setDialog({ kind: 'alerts' })}>
          {unread > 0 && <span className="ops-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}</Button>
        <Button className="pilot-tool-button" icon="help" ref={helpButton} aria-label="Help Center" onClick={() => help()}><span className="pilot-toolbar-label">Help</span></Button>
        <Button className="pilot-account-button" icon="users" aria-label="My HOUZEY account" aria-expanded={profileOpen}
          onClick={() => setProfileOpen(value => !value)}><span className="pilot-toolbar-label">{account.name || 'My account'}</span></Button>
      </div>}
    </div></header>

    <main className="pilot-layout" id="pilot-main">
      {account ? <WorkspaceNav view={staffRoute.view} workspace={workspace} go={go} busy={busy} /> : <div />}
      <div className="pilot-main stack">
        {profileOpen && account && <AccountPanel account={account} />}
        {error && <div className="pilot-alert" role="alert"><Icon name="alert" /><div><strong>{error.message}</strong>
          {Array.isArray(error.details) && <ul>{error.details.map(message => <li key={message}>{message}</li>)}</ul>}
          <Button icon="retry" onClick={refresh} disabled={busy}>Refresh</Button>
        </div></div>}
        {status && <p className="pilot-info" role="status">{status}</p>}
        {(page.loading && !page.value || session.loading || desk.loading && !desk.value || operation.loading && !operation.value) && <p className="muted" role="status">Loading workspace…</p>}
        {account && route.view === 'properties' && page.value && <>
          {!tour && (learning.value || savedProgress.length > 0) && !intro?.completed && (!intro?.snoozedUntil || Date.parse(intro.snoozedUntil) <= Date.now()) &&
            <GettingStarted start={orientationDialog} postpone={() => saveLearning(orientation, 'postpone', intro?.position ?? 0)} status={intro} />}
          <PropertyList properties={page.value} open={openProperty} add={() => go({ view: 'add' })}
            extra={extraProperties} openOperations={id => go({ view: 'units', scope: id })} />
        </>}
        {account && (route.view === 'add' || route.view === 'edit' && page.value) &&
          <PropertyForm key={route.id ?? 'new'} property={route.view === 'edit' ? page.value : null} save={saveProperty} busy={busy} help={help}
            cancel={() => route.id ? openProperty(route.id) : go({ view: 'properties' })} />}
        {page.value && route.view === 'property' &&
          <PropertyView property={page.value} busy={busy} openBook={openBook} help={help}
            startEditing={() => go({ view: 'edit', id: route.id })}
            manage={operationalProperties(workspace, 'units').some(prop => prop.id === route.id)
              ? () => go({ view: 'units', scope: route.id }) : null}
            openFirst={input => submit(propertyPath(route.id) + '/books', input, showBook)} />}
        {page.value && route.view === 'books' && <section className="stack">
          <header className="pilot-book-head"><div><h1>Property books</h1><p>Rent, reconciliation and approved closes for your reporting months.</p></div></header>
          <div className="card card-pad stack">{page.value.length ? <BookList books={page.value} open={openBook} />
            : <><h2>No reporting books yet</h2><Button className="pilot-copy" icon="right" onClick={() => go({ view: 'properties' })}>Open Properties</Button></>}</div>
        </section>}
        {page.value && route.view === 'queue' && <UnifiedQueue books={page.value} tasks={workspace?.tasks ?? []} properties={[...queueProperties.values()]}
          filters={route} change={changeFilters} open={openTask} refresh={refresh} />}
        {staffRoute.view === 'today' && workspace?.staff && !tour && (learning.value || savedProgress.length > 0) &&
          !intro?.completed && (!intro?.snoozedUntil || Date.parse(intro.snoozedUntil) <= Date.now()) &&
          <GettingStarted start={orientationDialog} postpone={() => saveLearning(orientation, 'postpone', intro?.position ?? 0)} status={intro} />}
        {isPortfolio && page.value && <PortfolioPage view={staffRoute.view} model={page.value} scope={staffRoute.scope}
          change={changeFilters} go={go} openBook={openBook} workspace={workspace} openTask={openTask} print={print}>
          {['payments', 'owner-finance'].includes(staffRoute.view) && operationPage}
        </PortfolioPage>}
        {workspace && operationalViews.includes(staffRoute.view) && operationPage}
        {book && <>
          <Button className="pilot-copy" tone="ghost" icon="left" disabled={busy} onClick={() => openProperty(book.propertyId)}>Property overview</Button>
          <BookView key={book.id} book={book} send={send} open={openBook} busy={busy} account={account} help={help} demo={demo}
            stageRegister={!demo ? async () => {
              try { return await send('rent-roll', await request(operationsPath(book.propertyId) + '/rent-roll?period=' + book.config.period)); }
              catch (error) { setFailure(error); return false; }
            } : null}
            openUnits={operationalProperties(workspace, 'units').some(row => row.id === book.propertyId)
              ? () => go({ view: 'units', scope: book.propertyId }) : null}
            procedures={() => setDialog({ kind: 'help', view: 'procedures' })} />
        </>}
        {documentToPrint && <article className={'pilot-print-sheet' + (documentToPrint.thermal ? ' thermal-receipt' : '')}>
          <header><p>HOUZEY ERP · {documentToPrint.property}</p><h1>{documentToPrint.title}</h1><p>{documentToPrint.id} · {documentToPrint.date}</p></header>
          <MoneyMetrics values={documentToPrint.rows} />
          {documentToPrint.digest && <p className="wrap-anywhere">SHA-256 {documentToPrint.digest}</p>}
        </article>}
      </div>
    </main>

    {tour && <TourCard key={tour.id} tour={tour} progress={progress} save={saveLearning} book={book}
      close={() => { setTour(null); setFocus({}); }} openGuide={help} />}
    {dialog?.kind === 'help' && <HelpCenter initial={dialog} close={closeDialog} book={book} progress={progress} recommend={recommend} save={saveLearning}
      jump={section => { closeDialog(); setFocus({ section }); }} onTour={selected => { setTour(selected); closeDialog(); }} onOrientation={orientationDialog}
      learningError={learning.error} retry={() => setLearningRevision(value => value + 1)} />}
    {dialog?.kind === 'alerts' && <Notifications items={workspace?.alerts ?? []} close={closeDialog} open={openAlert} />}
    {dialog?.kind === 'quick' && <Modal title="Quick actions" icon="plus" onClose={closeDialog}>
      <div className="stack-tight">{quick.filter(row => row[2]).map(([label, next]) => <Button key={label} onClick={() => go(next)} endIcon="chevronRight">{label}</Button>)}</div>
    </Modal>}
    {dialog?.kind === 'orientation' && <OrientationDialog progress={progress} save={saveLearning} close={closeDialog} />}
    {dialog?.kind === 'search' && <SearchDialog close={closeDialog} open={result => {
      if (result.propertyId) go({ view: result.view, scope: result.propertyId, target: result.id });
      else openBook(result.bookId, result.section, result.kind === 'book' ? null : result.kind + '-' + result.id);
      return true;
    }} />}
  </div>;
}

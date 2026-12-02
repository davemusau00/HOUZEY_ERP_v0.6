import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '../../src/styles.css';
import './demo.css';
import App from '../../src/App.jsx';
import { setDemoContext } from '../../src/lib/api.mjs';
import { actors, scenarios } from './scenarios.mjs';

const initialURL = new URL(location.href);
const requestedScenario = initialURL.searchParams.get('scenario');
const preferred = Object.hasOwn(scenarios, requestedScenario) ? requestedScenario : null;

async function demoRequest(path, context, payload) {
  const headers = context ? { 'X-HOUZEY-Demo-Context': context } : {};
  const response = await fetch('/demo/v1/' + path, payload == null ? { headers } : {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const body = await response.json();
  if (!response.ok) throw Object.assign(new Error(body.error), { status: response.status, reply: body });
  return body;
}

function Demo() {
  const [environment, setEnvironment] = useState(null);
  const [chosen, setChosen] = useState(preferred ?? 'agency-close');
  const [progress, setProgress] = useState([]);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const heading = useRef(null);
  const activeContext = useRef(null);
  const session = environment?.session;
  const scenario = scenarios[session?.scenario ?? chosen];
  const publicBase = environment?.publicOrigin;
  const active = !!session && !needsRefresh && (!preferred || !new URLSearchParams(location.search).has('scenario') || session.scenario === preferred);

  function update(result, openEntry = false) {
    activeContext.current = result.session?.context ?? null;
    setDemoContext(activeContext.current);
    if (openEntry && result.session) {
      history.replaceState(null, '', result.session.entry);
      setChosen(result.session.scenario);
    }
    setProgress([]);
    setEnvironment(result);
    setNeedsRefresh(false);
    setFailure('');
  }

  async function load() {
    try {
      const result = await demoRequest('session');
      if (preferred && result.session?.scenario !== preferred) {
        const opened = await demoRequest('enter', null, { scenario: preferred });
        update(opened, true);
        return;
      }
      if (result.session) setChosen(result.session.scenario);
      update(result, !!result.session && (requestedScenario === result.session.scenario || needsRefresh));
    } catch (error) {
      setFailure(error.message || 'The demo is temporarily unavailable.');
      if (error.reply) update({ ...error.reply, session: null });
      setFailure(error.message || 'The demo is temporarily unavailable.');
    }
  }

  const refreshProgress = useCallback(async () => {
    const context = activeContext.current;
    if (!context) return;
    try {
      const { progress } = await demoRequest('progress', context);
      if (context === activeContext.current) setProgress(progress);
    } catch (error) {
      if (context !== activeContext.current) return;
      if (error.status === 409 || error.status === 410) setNeedsRefresh(true);
      setFailure(error.message || 'Could not check scenario progress.');
    }
  }, []);

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!active) return undefined;
    void refreshProgress();
    window.addEventListener('focus', refreshProgress);
    const timer = setInterval(() => { if (!document.hidden) void refreshProgress(); }, 30_000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refreshProgress);
    };
  }, [session?.context, active, refreshProgress]);

  async function act(action, payload) {
    if (busy) return;
    setBusy(true);
    setFailure('');
    try {
      update(await demoRequest(action, needsRefresh ? null : session?.context, payload), true);
      setConfirmReset(false);
      requestAnimationFrame(() => heading.current?.focus());
    } catch (error) {
      if (error.status === 409 || error.status === 410) setNeedsRefresh(true);
      setFailure(error.message || 'Could not change the Acacia session.');
    } finally { setBusy(false); }
  }

  return <>
    <section className="demo-guide" aria-labelledby="demo-title">
      <div className="demo-guide-inner">
        <div className="demo-guide-heading">
          <div>
            <p className="demo-kicker"><span>Fictional data</span> Acacia Court</p>
            <h1 id="demo-title" ref={heading} tabIndex={-1}>{scenario.title}</h1>
          </div>
          {publicBase && <div className="demo-links">
            <a href={publicBase + '/demo'}>Scenario library</a>
            <a className="demo-cta" href={publicBase + '/book-a-walkthrough?source=' + encodeURIComponent(session?.scenario ?? chosen)}>Book a walkthrough</a>
          </div>}
        </div>
        <div className="demo-controls">
          <label>Scenario
            <select value={chosen} onChange={event => setChosen(event.target.value)} disabled={busy}>
              {Object.entries(scenarios).map(([slug, item]) => <option key={slug} value={slug}>{item.title}</option>)}
            </select>
          </label>
          {(!active || session.scenario !== chosen) && <button type="button" disabled={busy || !environment}
            onClick={() => act('enter', { scenario: chosen })}>Open scenario</button>}
          {active && <>
            <label>Current role
              <select value={session.role} onChange={event => act('role', { role: event.target.value })} disabled={busy}>
                {Object.entries(actors).map(([role, actor]) => <option key={role} value={role}>{actor.name}</option>)}
              </select>
            </label>
            <button type="button" disabled={busy} onClick={() => setConfirmReset(value => !value)}>Reset scenario</button>
          </>}
        </div>
        {confirmReset && active && <div className="demo-reset">
          <p>Start this scenario again from its original sample records?</p>
          <button type="button" disabled={busy} onClick={() => act('reset', {})}>Reset sample records</button>
          <button type="button" disabled={busy} onClick={() => setConfirmReset(false)}>Cancel</button>
        </div>}
        {failure && <p className="demo-error" role="alert">{failure} {(needsRefresh || !environment) && <button onClick={load}>Reload session</button>}</p>}
        {active ? <details className="demo-steps" open={!window.matchMedia('(max-width: 540px)').matches}>
          <summary>{session.scenario === 'explore' ? 'Using the practice workspace' : 'Steps in this scenario'}</summary>
          {scenarios[session.scenario].steps.length > 0 && <ol>{scenarios[session.scenario].steps.map(step => <li key={step}>{step}</li>)}</ol>}
          <p>Use sample details in the workspace. The demo saves fictional values for notes, messages and payment enquiries.</p>
          {session.scenario === 'reviewer' && <button onClick={refreshProgress} disabled={busy}>Check saved progress</button>}
        </details> : <p className="demo-intro">{environment ? 'Open a scenario to try it with fictional property records.' : 'Loading the Acacia workspace…'}</p>}
        {active && progress.length > 0 && <div className="demo-progress" role="status" aria-label="Saved scenario checkpoints">
          {progress.map(([label, done]) => <span key={label} className={done ? 'demo-done' : undefined}>{done ? 'Confirmed · ' : 'Pending · '}{label}</span>)}
        </div>}
      </div>
    </section>
    {active && <App key={session.context} demo={{ generation: session.generation, businessDate: environment.businessDate, refreshProgress }} />}
  </>;
}

createRoot(document.getElementById('root')).render(<Demo />);

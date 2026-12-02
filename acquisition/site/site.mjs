import { acquisitionSources } from './contract.mjs';

const form = document.querySelector('[data-enquiry]');
const picker = document.querySelector('[data-demo-picker]');
const receiptPage = document.querySelector('[data-receipt]');
const serviceStatus = document.querySelector('[data-service-status]');
const productPreview = document.querySelector('[data-product-preview]');
const receiptKey = 'houzey-enquiry-key';
const enquiryApi = '/api/public/v1';
const url = new URL(location.href);

function installProductPreview() {
  if (!productPreview) return;
  const tabs = [...productPreview.querySelectorAll('[data-preview-choice]')];
  const image = productPreview.querySelector('[data-preview-image]');
  const panel = productPreview.querySelector('[role="tabpanel"]');
  const title = productPreview.querySelector('[data-preview-title]');
  const detail = productPreview.querySelector('[data-preview-detail]');
  const link = productPreview.querySelector('[data-preview-link]');
  if (!tabs.length || !image || !panel || !title || !detail || !link) return;

  function activate(tab, focus = false) {
    for (const candidate of tabs) {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
    }
    if (focus) tab.focus();
    panel.setAttribute('aria-labelledby', tab.id);
    title.textContent = tab.dataset.title;
    detail.textContent = tab.dataset.detail;
    link.href = '/demo?scenario=' + encodeURIComponent(tab.dataset.scenario);
    link.dataset.demo = tab.dataset.scenario;
    image.classList.add('is-changing');
    image.src = '/assets/captures/' + tab.dataset.image + '.webp';
    image.alt = tab.dataset.alt;
    image.decode?.().catch(() => {}).then(() => requestAnimationFrame(() => image.classList.remove('is-changing')));
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : direction ? (index + direction + tabs.length) % tabs.length : -1;
      if (target < 0) return;
      event.preventDefault();
      activate(tabs[target], true);
    });
  });

  if (matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    productPreview.addEventListener('pointermove', event => {
      const bounds = productPreview.getBoundingClientRect();
      productPreview.style.setProperty('--glow-x', `${event.clientX - bounds.left}px`);
      productPreview.style.setProperty('--glow-y', `${event.clientY - bounds.top}px`);
    });
  }
}

function installMotion() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const targets = [...document.querySelectorAll([
    '.home-hero .hero-content', '.hero-figure', '.hero-proof > *', '.section-title', '.workflow-card',
    '.audience-band .card', '.proof-band .story-grid > *', '.prepare > *', '.pricing-lane > *',
    '.closing .wrap > *', '.page-intro .measure', '.card-grid > .card', '.narrow > .text-sections section',
    '.form-section .enquiry',
  ].join(','))];
  targets.forEach((target, index) => {
    target.classList.add('reveal-item');
    target.style.setProperty('--reveal-order', String(index % 4));
  });
  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -28px 0px' });
  targets.forEach(target => observer.observe(target));
}

function installNavigation() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  for (const anchor of header.querySelectorAll('nav a')) {
    const target = new URL(anchor.href, location.href).pathname.replace(/\/$/, '') || '/';
    const active = target === '/' ? location.pathname === '/' : location.pathname === target || location.pathname.startsWith(target + '/');
    if (active) anchor.setAttribute('aria-current', 'page');
  }
  let scheduled = false;
  const updateProgress = () => {
    scheduled = false;
    const range = document.documentElement.scrollHeight - window.innerHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
    document.documentElement.style.setProperty('--page-progress', String(progress));
  };
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateProgress);
  }, { passive: true });
  updateProgress();
}

installProductPreview();
installNavigation();

function browserKey() {
  try { return sessionStorage.getItem(receiptKey); }
  catch { return null; }
}

function rememberKey(key) {
  try {
    if (key) sessionStorage.setItem(receiptKey, key);
    else sessionStorage.removeItem(receiptKey);
  } catch {
    // Existing in-page retries remain available when browser storage is disabled.
  }
}

async function readReceipt(key) {
  const headers = key ? { 'X-Enquiry-Key': key } : {};
  const response = await fetch(enquiryApi + '/receipt', { cache: 'no-store', headers });
  if (!response.ok) throw new Error('The acknowledgement service is unavailable.');
  const result = await response.json();
  if (!result || !Object.hasOwn(result, 'receipt')) throw new Error('The acknowledgement response is incomplete.');
  return result.receipt;
}

function eastAfricaTime(value) {
  return new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function installForm() {
  const fieldset = form.querySelector('fieldset');
  const error = form.querySelector('[data-error]');
  const status = form.querySelector('[data-form-status]');
  let pendingKey = browserKey();
  let pendingBody;
  const sourceParameter = url.searchParams.get('source');
  const source = acquisitionSources.has(sourceParameter) ? sourceParameter : form.dataset.source;
  const preselect = source === 'agency' ? 'agency' : source === 'owner-operator' ? 'owner-operator' : '';
  if (preselect) form.elements.role.value = preselect;
  form.hidden = false;

  function showError(message, fields = {}) {
    error.textContent = message;
    error.hidden = !message;
    for (const control of form.querySelectorAll('[aria-invalid]')) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
    for (const detail of form.querySelectorAll('.field-error')) detail.remove();
    const unboundFields = [];
    for (const [name, detail] of Object.entries(fields)) {
      const control = form.elements.namedItem(name);
      if (!(control instanceof HTMLElement)) {
        unboundFields.push(detail);
        continue;
      }
      const label = document.createElement('span');
      label.className = 'field-error';
      label.id = 'enquiry-error-' + name;
      label.textContent = detail;
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', label.id);
      control.closest('label').append(label);
    }
    if (unboundFields.length) error.textContent += ' ' + unboundFields.join(' ');
    if (message) error.focus();
  }

  const takeToReceipt = () => location.assign('/request-received');
  function clearPending() {
    pendingKey = null;
    pendingBody = undefined;
    rememberKey(null);
  }
  const initial = readReceipt(pendingKey).then(receipt => {
    if (receipt && pendingKey) {
      rememberKey(null);
      pendingKey = null;
      status.replaceChildren('A request from this visit was received. ');
      const link = document.createElement('a');
      link.href = '/request-received';
      link.textContent = 'View its acknowledgement';
      status.append(link);
    }
  }).catch(() => {});

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fieldset.disabled) return;
    const values = new FormData(form);
    const body = JSON.stringify({
      name: values.get('name')?.trim(),
      contact: values.get('contact')?.trim(),
      role: values.get('role'),
      unitBand: values.get('unitBand'),
      requestType: form.dataset.request,
      noticeAccepted: values.get('noticeAccepted') === 'on',
      noticeVersion: form.dataset.notice,
      process: values.get('process')?.trim(),
      goals: values.get('goals')?.trim(),
      source,
    });
    showError('');
    fieldset.disabled = true;
    status.textContent = 'Checking and sending your request…';
    await initial;
    try {
      if (pendingKey) {
        const existing = await readReceipt(pendingKey);
        if (existing) return takeToReceipt();
      } else {
        await readReceipt();
        pendingKey = crypto.randomUUID();
        rememberKey(pendingKey);
      }
      if (pendingBody && pendingBody !== body) {
        showError('The previous request is still unconfirmed. Restore the original details and retry to recover it.');
        return;
      }
      pendingBody = body;
      const response = await fetch(enquiryApi + '/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': pendingKey },
        body: pendingBody,
      });
      const result = await response.json();
      if (response.ok && result?.receipt?.reference) return takeToReceipt();
      if (response.status === 400 || response.status === 410) {
        clearPending();
        showError(result.error || 'Review your details and try again.', result.fields);
        return;
      }
      if (response.status === 409 && await readReceipt(pendingKey)) return takeToReceipt();
      showError(result?.error || 'The request could not be confirmed. Retry to check for a saved request.');
    } catch {
      let recovered = null;
      if (pendingKey) recovered = await readReceipt(pendingKey).catch(() => null);
      if (recovered) return takeToReceipt();
      showError('We could not confirm the request. Retry with the same details to check for a saved request.');
    } finally {
      status.replaceChildren();
      fieldset.disabled = false;
    }
  });
}

if (form) installForm();
installMotion();
if (picker) {
  const selected = url.searchParams.get('scenario');
  const link = [...picker.querySelectorAll('[data-demo]')].find(candidate => candidate.dataset.demo === selected);
  if (link) location.replace(link.href);
}

if (receiptPage) {
  const message = receiptPage.querySelector('[data-receipt-message]');
  readReceipt(browserKey()).then(receipt => {
    if (!receipt) {
      message.textContent = 'No saved request was found in this browser. Return to the form if you need to retry.';
      return;
    }
    receiptPage.querySelector('[data-reference]').textContent = receipt.reference;
    receiptPage.querySelector('[data-received]').textContent = eastAfricaTime(receipt.receivedAt);
    receiptPage.querySelector('dl').hidden = false;
    message.textContent = 'We received your request. The HOUZEY team will use the work contact you provided to follow up.';
  }).catch(() => {
    message.textContent = 'The acknowledgement is temporarily unavailable. Reload this page to try again.';
  });
}

if (serviceStatus) {
  const labels = new Map([
    ['operational', 'Operational'], ['degraded', 'Degraded'], ['unavailable', 'Unavailable'],
  ]);
  fetch('/status-observations.json', { cache: 'no-store' }).then(response => {
    if (!response.ok) throw new Error('No status observation.');
    return response.json();
  }).then(observation => {
    const age = Date.now() - Date.parse(observation?.observedAt);
    if (!Number.isFinite(age) || age < -10_000 || age > 5 * 60_000) return;
    serviceStatus.querySelector('[data-observation]').textContent = 'Observed ' + eastAfricaTime(observation.observedAt) + ' EAT';
    for (const element of serviceStatus.querySelectorAll('[data-service]')) {
      element.textContent = labels.get(observation.services?.[element.dataset.service]) || 'Unknown';
    }
  }).catch(() => {});
}

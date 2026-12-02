import { apiBase } from '../../shared/api.mjs';

let demoContext;

export function setDemoContext(context) {
  demoContext = context;
}

export function evidencePath(path) {
  return apiBase + path + (demoContext ? '?context=' + encodeURIComponent(demoContext) : '');
}

export async function request(path, options) {
  if (demoContext) {
    const headers = new Headers(options?.headers);
    headers.set('X-HOUZEY-Demo-Context', demoContext);
    options = { ...options, headers };
  }
  const response = await fetch(apiBase + path, options);
  const reply = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(reply?.error ?? 'HOUZEY could not complete the request.');
    error.status = response.status;
    error.details = reply?.details;
    throw error;
  }
  if (!reply || typeof reply !== 'object') throw new Error('The working server returned an incomplete response.');
  return reply;
}

export const sendJSON = (path, input, { method = 'POST', key } = {}) => request(path, {
  method, headers: { 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) }, body: JSON.stringify(input),
});

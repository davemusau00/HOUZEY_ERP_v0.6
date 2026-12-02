export const noticeVersionDefault = '2026-12-01';

export const requestTypes = Object.freeze({
  walkthrough: 'Walkthrough', quote: 'Quote', pilot: 'Pilot',
});

export const leadRoles = Object.freeze({ agency: 'Agency', 'owner-operator': 'Owner-operator' });

export const unitBands = ['1-20', '21-50', '51-100', '101-250', '251-500', '501+', 'unsure'];

export const sources = new Set([
  'home', 'pricing', 'agency', 'owner-operator', 'contact', 'walkthrough', 'pilot', 'demo',
  'agency-close', 'owner-close', 'reviewer', 'tenant', 'owner-portal', 'portfolio', 'repair', 'team', 'explore',
]);

export const stages = Object.freeze({
  new: 'New', assigned: 'Assigned', contacted: 'Contacted', qualified: 'Qualified',
  'handed-off': 'Handed to onboarding', closed: 'Closed',
});

export const leadReference = /^HZ-[A-F0-9]{24}$/;
export const requestKey = /^[A-Za-z0-9_-]{16,100}$/;
export const staffName = /^[a-z][a-z0-9._-]{1,39}$/;

export class IntakeError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const string = value => typeof value === 'string' ? value.trim() : '';
const safeText = value => !/[\x00-\x08\x0B-\x1F\x7F]/u.test(value);

function isContact(value) {
  if (value.length > 160) return false;
  if (value.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value);
  const digits = value.replace(/\D/g, '');
  return /^\+?[0-9 ().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
}

export function validateEnquiry(input, noticeVersion) {
  const possibleFields = new Set(['name', 'contact', 'role', 'unitBand', 'requestType', 'noticeAccepted',
    'noticeVersion', 'process', 'goals', 'source']);
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !possibleFields.has(key))) {
    throw new IntakeError(400, 'Send the enquiry form fields as a JSON object.');
  }

  const { role, unitBand, requestType, noticeAccepted, source = null } = input;
  const name = string(input.name);
  const contact = string(input.contact);
  const process = string(input.process);
  const goals = string(input.goals);
  const fields = {};
  if (!name || name.length > 90 || !safeText(name) || /[\t\n]/.test(name)) fields.name = 'Enter your name, up to 90 characters.';
  if (!isContact(contact)) fields.contact = 'Enter a work email address or phone number.';
  if (typeof role !== 'string' || !Object.hasOwn(leadRoles, role)) fields.role = 'Choose an operating role.';
  if (!unitBands.includes(unitBand)) fields.unitBand = 'Choose a unit band.';
  if (typeof requestType !== 'string' || !Object.hasOwn(requestTypes, requestType)) fields.requestType = 'Choose a request type.';
  if (noticeAccepted !== true) fields.noticeAccepted = 'Confirm that you have read the enquiry notice.';
  if (input.noticeVersion !== noticeVersion) fields.noticeVersion = 'The enquiry notice has changed. Reload the form and review it.';
  if (process.length > 500 || !safeText(process) || ('process' in input && typeof input.process !== 'string')) fields.process = 'Use up to 500 characters for your current process.';
  if (goals.length > 500 || !safeText(goals) || ('goals' in input && typeof input.goals !== 'string')) fields.goals = 'Use up to 500 characters for your goals.';
  if (source !== null && !sources.has(source)) fields.source = 'Open the enquiry through a HOUZEY page.';
  if (Object.keys(fields).length) throw new IntakeError(400, 'Review the highlighted fields.', fields);

  return { name, contact, role, unitBand, requestType, noticeVersion, source, process, goals };
}

export function validateStaffAction(input, accounts) {
  const { action, assignee } = input;
  const version = typeof input.version === 'string' && /^[1-9][0-9]{0,14}$/.test(input.version) ? Number(input.version) : 0;
  const note = string(input.note);
  if (!version) throw new IntakeError(400, 'Reload the enquiry before saving.');
  if (!['claim', 'assign', 'contacted', 'qualified', 'handed-off', 'closed'].includes(action)) {
    throw new IntakeError(400, 'Choose a follow-up action.');
  }
  if (action === 'assign' && !accounts.has(assignee)) throw new IntakeError(400, 'Choose an active staff member.');
  if (note.length > 500 || !safeText(note)) throw new IntakeError(400, 'Use up to 500 characters for the follow-up note.');
  if (!['claim', 'assign'].includes(action) && !note) throw new IntakeError(400, 'Record the outcome or next action.');
  return { action, version, note, assignee };
}

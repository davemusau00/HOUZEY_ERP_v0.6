import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const policyPages = {
  privacy: 'Privacy notice',
  terms: 'Website and demonstration terms',
  security: 'Security and access',
  'data-processing': 'Data processing',
};

function url(value, name, { production, origin = false }) {
  const result = new URL(value);
  const scheme = result.protocol === 'https:' || (!production && result.protocol === 'http:');
  if (!scheme || result.username || result.password || result.hash || (origin && result.href !== result.origin + '/')) {
    throw new Error(name + ' must be a valid ' + (production ? 'HTTPS' : 'HTTP or HTTPS') + (origin ? ' origin.' : ' URL.'));
  }
  return origin ? result.origin : result.href;
}

function email(value, name) {
  if (!/^[a-zA-Z0-9._+-]{1,64}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value)) {
    throw new Error(name + ' must be a single email address.');
  }
  return value;
}

async function readPolicies(filename) {
  const policies = JSON.parse(await readFile(resolve(filename), 'utf8'));
  for (const key of Object.keys(policyPages)) {
    const policy = policies[key];
    const sectionsAreValid = Array.isArray(policy?.sections) && policy.sections.length > 0 &&
      policy.sections.every(section => (
        typeof section?.heading === 'string' && section.heading.trim() &&
        Array.isArray(section.body) && section.body.length > 0 &&
        section.body.every(line => typeof line === 'string' && line.trim())
      ));
    if (!sectionsAreValid || !/^\d{4}-\d{2}-\d{2}$/.test(policy.effectiveDate) ||
      !Number.isFinite(Date.parse(policy.effectiveDate)) || new Date(policy.effectiveDate).toISOString().slice(0, 10) !== policy.effectiveDate) {
      throw new Error('An effective date and reviewed sections are required for the ' + key + ' policy.');
    }
  }
  return policies;
}

export async function loadSiteConfig(env = process.env) {
  const stage = env.HOUZEY_PUBLIC_STAGE || 'preview';
  if (stage !== 'preview' && stage !== 'production') throw new Error('Choose preview or production for HOUZEY_PUBLIC_STAGE.');
  const production = stage === 'production';
  function setting(name, fallback = '') {
    const value = env[name]?.trim();
    if (!value && production) throw new Error('Provide ' + name + ' for a production public site build.');
    return value || fallback;
  }
  const publicOrigin = url(setting('HOUZEY_PUBLIC_ORIGIN', 'http://127.0.0.1:8800'), 'HOUZEY_PUBLIC_ORIGIN', { production, origin: true });
  const demoOrigin = url(setting('HOUZEY_DEMO_ORIGIN', 'http://127.0.0.1:8801'), 'HOUZEY_DEMO_ORIGIN', { production, origin: true });
  const privateUrl = setting('HOUZEY_PRIVATE_APP_URL');
  const privateAppUrl = privateUrl && url(privateUrl, 'HOUZEY_PRIVATE_APP_URL', { production });
  if (publicOrigin === demoOrigin || (privateAppUrl && [publicOrigin, demoOrigin].includes(new URL(privateAppUrl).origin))) {
    throw new Error('Use separate public, demo and private application origins.');
  }
  const legalEntity = setting('HOUZEY_PUBLIC_LEGAL_ENTITY');
  const privacyEmail = setting('HOUZEY_PUBLIC_PRIVACY_CONTACT');
  const contactEmail = setting('HOUZEY_PUBLIC_CONTACT');
  const noticeVersion = setting('HOUZEY_PUBLIC_NOTICE_VERSION', '2026-12-01');
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(noticeVersion)) throw new Error('Invalid notice version.');
  const retentionDays = Number(setting('HOUZEY_PUBLIC_LEAD_RETENTION_DAYS', '180'));
  if (!Number.isInteger(retentionDays) || retentionDays < 1) throw new Error('Provide a positive number of days for enquiry retention.');
  const policyFile = setting('HOUZEY_PUBLIC_POLICIES_FILE');
  const release = setting('HOUZEY_PUBLIC_RELEASE', '0.6.0-public-preview');
  if (!/^[a-zA-Z0-9._-]{1,100}$/.test(release)) throw new Error('Provide a release identifier using letters, numbers, hyphens or dots.');
  return {
    stage,
    production,
    publicOrigin,
    demoOrigin,
    privateAppUrl,
    legalEntity,
    privacyContact: privacyEmail && email(privacyEmail, 'HOUZEY_PUBLIC_PRIVACY_CONTACT'),
    contact: contactEmail && email(contactEmail, 'HOUZEY_PUBLIC_CONTACT'),
    noticeVersion,
    retentionDays,
    policies: policyFile ? await readPolicies(policyFile) : {},
    acceptsEnquiries: production || ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(publicOrigin).hostname),
    release,
  };
}

import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { staffName } from './contract.mjs';

const derive = promisify(scrypt);
const hashBytes = 64;
const dummy = { salt: Buffer.alloc(16), hash: Buffer.alloc(hashBytes) };

export function staffCredential(password) {
  if (password.length < 16 || password.length > 256 || /[\x00-\x1F\x7F]/.test(password)) {
    throw new Error('Choose a password from 16 to 256 characters without control characters.');
  }
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, hashBytes);
  return { salt: salt.toString('hex'), hash: hash.toString('hex') };
}

export function loadStaffAccounts(filename, localPassword) {
  if (!filename && !localPassword) throw new Error('Configure HOUZEY_STAFF_AUTH_FILE for the staff queue.');
  const data = filename ? JSON.parse(readFileSync(filename, 'utf8')) : { 'local-sales': staffCredential(localPassword) };
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length) {
    throw new Error('Configure at least one named staff account.');
  }
  return new Map(Object.entries(data).map(([name, credential]) => {
    if (!staffName.test(name) || !/^[a-f0-9]{32}$/i.test(credential?.salt ?? '') || !/^[a-f0-9]{128}$/i.test(credential?.hash ?? '')) {
      throw new Error('A staff account has an invalid username, salt or credential hash.');
    }
    return [name, { salt: Buffer.from(credential.salt, 'hex'), hash: Buffer.from(credential.hash, 'hex') }];
  }));
}

export async function authenticate(authorization, accounts) {
  if (typeof authorization !== 'string' || authorization.length > 1500) return null;
  const encoded = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization)?.[1];
  if (!encoded) return null;
  let decoded;
  try { decoded = new TextDecoder('utf8', { fatal: true }).decode(Buffer.from(encoded, 'base64')); }
  catch { return null; }
  const delimiter = decoded.indexOf(':');
  if (delimiter < 1) return null;
  const name = decoded.slice(0, delimiter);
  const password = decoded.slice(delimiter + 1);
  if (!staffName.test(name) || password.length < 16 || password.length > 256) return null;
  const record = accounts.get(name);
  const { salt, hash } = record ?? dummy;
  const accepted = timingSafeEqual(await derive(password, salt, hashBytes), hash);
  return accepted && record ? name : null;
}

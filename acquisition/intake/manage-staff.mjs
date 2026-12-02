import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { stdin, stderr } from 'node:process';
import { staffCredential } from './auth.mjs';
import { staffName } from './contract.mjs';

function promptHidden(label) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') throw new Error('Run credential setup from an interactive terminal.');
  stderr.write(label);
  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (error) => {
      stdin.off('data', read);
      stdin.setRawMode(false);
      stdin.pause();
      stderr.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    function read(chunk) {
      for (const character of chunk) {
        if (character === '\u0003') { finish(new Error('Credential setup cancelled.')); return; }
        if (character === '\r' || character === '\n') { finish(); return; }
        if (character === '\u007F' || character === '\b') value = Array.from(value).slice(0, -1).join('');
        else if (!/[\x00-\x1F]/.test(character) && value.length < 257) value += character;
      }
    }
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.on('data', read);
    stdin.resume();
  });
}

try {
  const [action, filename, user, ...unexpected] = process.argv.slice(2);
  if (!['set', 'remove'].includes(action) || !filename || !staffName.test(user ?? '') || unexpected.length) {
    throw new Error('Usage: node acquisition/intake/manage-staff.mjs set|remove /secure/path/staff.json account-name');
  }
  const accounts = existsSync(filename) ? JSON.parse(readFileSync(filename, 'utf8')) : {};
  if (accounts === null || typeof accounts !== 'object' || Array.isArray(accounts)) throw new Error('The staff credentials file is invalid.');
  if (action === 'set') {
    const password = await promptHidden('New staff password (hidden): ');
    if (password !== await promptHidden('Repeat staff password (hidden): ')) throw new Error('The passwords differ.');
    accounts[user] = staffCredential(password);
  } else {
    if (!Object.hasOwn(accounts, user)) throw new Error('The named staff account does not exist.');
    if (Object.keys(accounts).length === 1) throw new Error('Set a replacement staff account before removing the last account.');
    delete accounts[user];
  }
  const temporary = `${filename}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(accounts, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    renameSync(temporary, filename);
  } finally {
    rmSync(temporary, { force: true });
  }
  stderr.write('Staff credential updated. Restart the staff intake service to load the change.\n');
} catch (error) {
  stderr.write(error.message + '\n');
  process.exitCode = 1;
}

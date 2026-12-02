import { spawnSync } from 'node:child_process';

const commands = [
  [process.execPath, ['acquisition/site/build.mjs']],
  [process.execPath, ['acquisition/demo/build.mjs']],
  [process.execPath, ['acquisition/demo/seed.mjs']],
  [process.execPath, ['--test', 'acquisition/site/site.test.mjs', 'acquisition/demo/demo.test.mjs', 'acquisition/intake/intake.test.mjs', 'acquisition/deploy/status-content.test.mjs']],
];
for (const [command, args] of commands) {
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env, windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

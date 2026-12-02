import { startIntake } from './server.mjs';

try {
  const intake = await startIntake();
  for (const [scope, server] of Object.entries(intake.servers)) {
    const { address, port } = server.address();
    console.log(`HOUZEY acquisition ${scope} listening on ${address}:${port}`);
  }
  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    await intake.close();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('HOUZEY acquisition could not start.', error.message);
  process.exitCode = 1;
}

import { execSync } from 'child_process';
import { resolve } from 'node:path';

const repoRoot = resolve(new URL('.', import.meta.url).pathname, '../../');

export default async function globalTeardown(): Promise<void> {
  // Tear down all Docker Compose services started by global-setup. Ignore
  // errors so a failed teardown never masks a test failure.
  try {
    execSync('docker compose down', {
      stdio: 'inherit',
      cwd: repoRoot,
    });
  } catch {
    // eslint-disable-next-line no-console
    console.log('[global-teardown] docker compose down completed with errors');
  }
}

import { defineConfig } from '@playwright/test';

// The spec talks to the Vite dev server on 5173. Start it here (or reuse one that is already running),
// so nobody has to background `vite` and sleep before running the tests.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173/',
    reuseExistingServer: true,
    stdout: 'ignore',
  },
});

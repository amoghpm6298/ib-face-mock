import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    // Specs navigate with goto('./') so they land on this path directly.
    // goto('/') resolves to the server root, which vite answers with a 302
    // to the base — and Chrome intermittently aborts that redirect
    // (net::ERR_ABORTED), which was the whole of this suite's flakiness.
    baseURL: 'http://localhost:5183/drip-campaigns/',
    // Reuse the system-installed Chrome, same convention used throughout
    // this project's own verification scripts — avoids downloading a
    // separate browser binary.
    channel: 'chrome',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    // Serves the built output rather than running the dev server. Two
    // reasons: it is what actually ships, and the dev server holds a module
    // graph in memory and transforms every source file per request, which is
    // what made this suite unrunnable on a machine short of RAM.
    //
    // reuseExistingServer means anything already listening on this port is
    // adopted instead, so serving dist by hand still works.
    command: 'npm run build && npx vite preview --port 5183',
    url: 'http://localhost:5183/drip-campaigns/',
    reuseExistingServer: true,
    timeout: 30000,
  },
});

import { cpus } from 'node:os'
import { defineConfig, devices } from '@playwright/test'

/**
 * Browser selection.
 *
 * We drive the Google Chrome already installed on this machine rather than
 * downloading Playwright's ~195 MB bundled Chromium build. Chrome is a
 * supported channel, so this is a first-class configuration, not a workaround.
 *
 * Override with PLAYWRIGHT_CHANNEL=chromium (after `npx playwright install
 * chromium`) or =msedge where Chrome is unavailable, e.g. on CI runners.
 */
type Channel = 'chrome' | 'msedge' | 'chromium'
const channel = (process.env['PLAYWRIGHT_CHANNEL'] ?? 'chrome') as Channel

/**
 * How many browsers run at once.
 *
 * Playwright's default — half the logical CPUs — assumes a worker costs about a
 * core. Here a worker is a whole Chrome *plus*, in three specs, a site build and
 * an HTTP server, so it costs considerably more. Measured on this 20-thread
 * machine, the whole suite takes ~24s at six workers and ~28–30s at the default
 * ten: the extra workers spend their time re-running fixture builds that
 * `beforeAll` repeats once per worker, not doing anything the suite needs.
 *
 * The margin matters as much as the speed. When the machine is busy — leftover
 * browsers from an interrupted run, another build — a freshly launched Chrome
 * can stall on its very first navigation until it is abandoned with
 * `net::ERR_ABORTED`, which surfaces as a failure in whichever `beforeEach`
 * happened to be navigating. Fewer concurrent browsers leaves room for that
 * spike instead of tripping over it.
 *
 * Expressed relative to the machine so a small CI runner is not handed six.
 */
const workers = Math.min(6, Math.max(1, Math.floor(cpus().length / 2)))

/**
 * Every e2e spec starts and stops its own server (see the specs), because each
 * case needs a differently-rooted site: a subpath mount, a rewrite-mode mount,
 * a rewrite-mode-without-rules mount, and so on.
 */
export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  workers,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list']] : [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    video: 'off',
  },
  projects: [{ name: channel, use: { ...devices['Desktop Chrome'], channel } }],
})

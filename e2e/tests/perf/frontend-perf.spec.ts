import type { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/test-fixtures';

const CWV_THRESHOLDS = { LCP: 2500, CLS: 0.1, INP: 200 };

interface CwvMetrics {
  LCP?: number;
  CLS?: number;
  INP?: number;
}

interface CwvWindow extends Window {
  __cwv?: CwvMetrics;
}

const PAGES = [
  { path: '/', name: 'root', protected: false },
  { path: '/login', name: 'login', protected: false },
  { path: '/profile', name: 'profile', protected: true },
  { path: '/roles', name: 'roles', protected: true },
  { path: '/permissions', name: 'permissions', protected: true },
  { path: '/users', name: 'user-management', protected: true },
];

const webVitalsPath = new URL(
  '../../node_modules/web-vitals/dist/web-vitals.iife.js',
  import.meta.url
).pathname;

const setupScript = `
  (function() {
    const wv = window.webVitals;
    if (!wv) return;
    window.__cwv = {};
    wv.onLCP((m) => { window.__cwv.LCP = m.value; });
    wv.onCLS((m) => { window.__cwv.CLS = m.value; });
    wv.onINP((m) => { window.__cwv.INP = m.value; });
  })();
`;

async function seedToken(page: Page, token: string | undefined): Promise<void> {
  if (token) {
    await page.addInitScript({
      content: `localStorage.setItem('opsx_access_token', ${JSON.stringify(token)});`,
    });
  }
}

async function installWebVitals(page: Page): Promise<void> {
  // Playwright reads and injects the script before each navigation; no raw
  // file I/O in test code (avoids a test-file stub per rule 8 Nullables).
  await page.addInitScript({ path: webVitalsPath });
  await page.addInitScript({ content: setupScript });
}

async function flushAndReadCwv(page: Page): Promise<CwvMetrics | null> {
  // web-vitals reports CLS and INP on pagehide; flush before reading.
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
  });
  return page.evaluate<CwvMetrics | null>(() => (window as unknown as CwvWindow).__cwv ?? null);
}

function assertCwv(name: string, metrics: CwvMetrics | null): void {
  if (!metrics) {
    throw new Error(`[${name}] no web-vitals metrics captured (all undefined)`);
  }
  const { LCP, CLS, INP } = metrics;
  // Spec: LCP is always reported on page load — enforce it unconditionally.
  if (LCP === undefined) {
    throw new Error(`[${name}] LCP metric not captured by web-vitals`);
  }
  console.log(`[${name}] LCP: ${LCP.toFixed(0)}ms`);
  expect(LCP).toBeLessThan(CWV_THRESHOLDS.LCP);
  // CLS finalizes on pagehide (flushed above); INP requires user interaction.
  // Enforce each when web-vitals reports it; skip when undefined.
  if (CLS !== undefined) {
    console.log(`[${name}] CLS: ${CLS.toFixed(4)}`);
    expect(CLS).toBeLessThan(CWV_THRESHOLDS.CLS);
  }
  if (INP !== undefined) {
    console.log(`[${name}] INP: ${INP.toFixed(0)}ms`);
    expect(INP).toBeLessThan(CWV_THRESHOLDS.INP);
  }
}

test.describe('frontend Core Web Vitals', () => {
  for (const { path, name, protected: isProtected } of PAGES) {
    test(`${name} page meets CWV budgets`, async ({ page, adminToken }) => {
      // adminToken fixture logs in via backend (:3000) — correct port.
      await seedToken(page, isProtected ? adminToken : undefined);
      await installWebVitals(page);

      await page.goto(path);
      // networkidle with a bounded timeout; pages with background polling may
      // never settle, so cap the wait rather than hang indefinitely.
      await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});

      const metrics = await flushAndReadCwv(page);
      assertCwv(name, metrics);
    });
  }
});

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { buildAuthApp, seedUsersAndTokens } from '../integration/test-app.js';

describe('Backend concurrent load (smoke)', () => {
  let app: ReturnType<typeof buildAuthApp>['app'];
  let adminToken: string;

  beforeAll(async () => {
    const { app: testApp, tokenService, userService } = buildAuthApp();
    app = testApp;
    const { adminToken: token } = await seedUsersAndTokens(userService, tokenService);
    adminToken = token;
  });

  afterAll(() => {
    // No server to close: supertest binds to the express app directly.
  });

  const runConcurrent = async (
    path: string,
    token: string | undefined,
    iterations: number,
    concurrency: number
  ) => {
    const latencies: number[] = [];
    let errors = 0;

    const batch = async () => {
      const start = Date.now();
      let res;
      if (token) {
        res = await request(app).get(path).set('Authorization', `Bearer ${token}`);
      } else {
        res = await request(app).get(path);
      }
      latencies.push(Date.now() - start);
      if (res.status >= 400) {
        errors += 1;
      }
    };

    for (let i = 0; i < iterations; i++) {
      await Promise.all(Array.from({ length: concurrency }, () => batch()));
    }

    latencies.sort((a, b) => a - b);
    const p95Index = Math.ceil(latencies.length * 0.95) - 1;
    const p95 = latencies[Math.max(0, p95Index)];
    const errorRate = errors / (iterations * concurrency);

    return { p95, errorRate, total: latencies.length };
  };

  it('GET /health stays under load thresholds', async () => {
    // /health is exempt from rate limiting — full 50 x 20 load.
    const result = await runConcurrent('/health', undefined, 20, 50);

    expect(result.errorRate).toBeLessThan(0.01);
    expect(result.p95).toBeLessThan(500);
    expect(result.total).toBe(20 * 50);
  });

  it('GET /auth/me stays under load thresholds with bearer token', async () => {
    // /auth/me is rate-limited (default 100 requests / 60s per IP), so use a
    // smaller load to stay under the limit while still exercising concurrency.
    const result = await runConcurrent('/auth/me', adminToken, 5, 10);

    expect(result.errorRate).toBeLessThan(0.01);
    expect(result.p95).toBeLessThan(500);
    expect(result.total).toBe(5 * 10);
  });
});

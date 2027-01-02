import { test, expect } from '../fixtures/test-fixtures';
import { randomUUID } from 'node:crypto';

test.describe('auth flow (e2e)', () => {
  test('register → login → access protected route → 401 without token', async ({
    backend,
    cleanup,
  }) => {
    const email = `e2e-${randomUUID()}@example.com`;

    // 1. Register a new user.
    const registerRes = await backend.post('/auth/register', {
      data: { email, password: 'E2e.Test.Password123!' },
    });
    expect(registerRes.ok()).toBeTruthy();
    expect(registerRes.status()).toBe(201);
    const registerBody = await registerRes.json();
    expect(registerBody.user.email).toBe(email);

    // 2. Log in and obtain a bearer token.
    const loginRes = await backend.post('/auth/login', {
      data: { email, password: 'E2e.Test.Password123!' },
    });
    expect(loginRes.ok()).toBeTruthy();
    expect(loginRes.status()).toBe(200);
    const loginBody = await loginRes.json();
    const accessToken = loginBody.accessToken;
    expect(typeof accessToken).toBe('string');
    expect(accessToken.length).toBeGreaterThan(0);

    // 3. Access a protected route with the bearer token → 200.
    const meRes = await backend.get('/auth/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(meRes.ok()).toBeTruthy();
    expect(meRes.status()).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.user.email).toBe(email);

    // 4. Access the same protected route without a token → 401.
    const noTokenRes = await backend.get('/auth/me');
    expect(noTokenRes.status()).toBe(401);
    const noTokenBody = await noTokenRes.json();
    expect(noTokenBody.error).toBeDefined();
  });

  test('rejects invalid credentials with 401', async ({ backend }) => {
    const res = await backend.post('/auth/login', {
      data: { email: 'admin@example.com', password: 'wrong-password' },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.error).toBe('invalid credentials');
  });
});

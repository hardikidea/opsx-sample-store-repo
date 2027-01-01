import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { securityHeaders } from "../middleware/security-headers.js";

function fakeRes() {
  const headers: Record<string, string> = {};
  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = String(value);
      return res;
    },
    removeHeader(name: string) {
      delete headers[name.toLowerCase()];
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    get headers() {
      return headers;
    },
  } as any;
  return res;
}

function fakeNext() {
  const next = () => {
    next.called = true;
  };
  next.called = false;
  return next;
}

let originalEnv: { NODE_ENV: string | undefined; CORS_ORIGINS: string | undefined };

beforeEach(() => {
  originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
  };
});

afterEach(() => {
  if (originalEnv.NODE_ENV === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalEnv.NODE_ENV;
  }
  if (originalEnv.CORS_ORIGINS === undefined) {
    delete process.env.CORS_ORIGINS;
  } else {
    process.env.CORS_ORIGINS = originalEnv.CORS_ORIGINS;
  }
});

describe("security-headers middleware", () => {
  it("sets strict CSP and HSTS in production", () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://app.example.com";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: {} } as any, res, next);
    expect(next.called).toBe(true);
    const csp = res.headers["content-security-policy"];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers["strict-transport-security"]).toBeDefined();
  });

  it("throws a config error in production without CORS_ORIGINS", () => {
    process.env.NODE_ENV = "production";
    delete process.env.CORS_ORIGINS;
    expect(() => securityHeaders()).toThrow(/CORS_ORIGINS/);
  });

  it("sets relaxed CSP and omits HSTS in development", () => {
    process.env.NODE_ENV = "development";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: {} } as any, res, next);
    const csp = res.headers["content-security-policy"];
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws://localhost:5173");
    expect(csp).toContain("http://localhost:5173");
    expect(res.headers["strict-transport-security"]).toBeUndefined();
  });

  it("sets CORS headers with credentials for an allowed origin", () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://app.example.com";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: { origin: "https://app.example.com" } } as any, res, next);
    expect(res.headers["access-control-allow-origin"]).toBe("https://app.example.com");
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("does not set Access-Control-Allow-Origin for a disallowed origin", () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://app.example.com";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: { origin: "https://evil.example.com" } } as any, res, next);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("sets standard security headers on every response", () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://app.example.com";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: {} } as any, res, next);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["referrer-policy"]).toBeDefined();
    expect(res.headers["x-frame-options"]).toBeDefined();
  });

  it("omits HSTS and sets dev CSP when NODE_ENV is unset", () => {
    delete process.env.NODE_ENV;
    delete process.env.CORS_ORIGINS;
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: {} } as any, res, next);
    expect(res.headers["strict-transport-security"]).toBeUndefined();
    const csp = res.headers["content-security-policy"];
    expect(csp).toContain("'unsafe-eval'");
  });

  it("does not set CORS headers when no Origin header is present", () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://app.example.com";
    const mw = securityHeaders();
    const res = fakeRes();
    const next = fakeNext();
    mw({ headers: {} } as any, res, next);
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

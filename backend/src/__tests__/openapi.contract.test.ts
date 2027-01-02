import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { load } from "js-yaml";

const SPEC_PATH = new URL(
  "../../../openspec/changes/openapi-contract-20270102/openapi.yaml",
  import.meta.url
).pathname;

type OpenAPISpec = Record<string, unknown>;

function loadSpec(): OpenAPISpec {
  return load(readFileSync(SPEC_PATH, "utf8")) as OpenAPISpec;
}

function operation(spec: OpenAPISpec, path: string, method: string): Record<string, unknown> {
  const paths = spec.paths as Record<string, Record<string, unknown>>;
  expect(paths, "spec.paths must be defined").toBeDefined();
  const item = paths[path];
  expect(item, `missing path ${path}`).toBeDefined();
  const op = item[method];
  expect(op, `missing ${method.toUpperCase()} ${path}`).toBeDefined();
  return op;
}

describe("OpenAPI contract (openapi.yaml)", () => {
  it("parses as valid OpenAPI 3.1 YAML", () => {
    const spec = loadSpec();
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.info).toBeDefined();
    expect((spec.info as Record<string, unknown>).title).toBeDefined();
    expect((spec.info as Record<string, unknown>).version).toBeDefined();
    expect(Array.isArray(spec.servers)).toBe(true);
    expect(spec.components).toBeDefined();
  });

  it("declares a bearerAuth HTTP Bearer security scheme", () => {
    const spec = loadSpec();
    const schemes = (spec.components as Record<string, unknown>).securitySchemes as
      | Record<string, unknown>
      | undefined;
    expect(schemes).toBeDefined();
    const bearerAuth = schemes?.bearerAuth as Record<string, unknown> | undefined;
    expect(bearerAuth).toBeDefined();
    expect(bearerAuth?.type).toBe("http");
    expect(bearerAuth?.scheme).toBe("bearer");
  });

  const publicRoutes: Array<{ path: string; method: string }> = [
    { path: "/", method: "get" },
    { path: "/health", method: "get" },
    { path: "/health/time", method: "get" },
    { path: "/auth/register", method: "post" },
    { path: "/auth/login", method: "post" },
    { path: "/auth/refresh", method: "post" },
    { path: "/auth/logout", method: "post" },
    { path: "/auth/password-reset/request", method: "post" },
    { path: "/auth/password-reset/confirm", method: "post" },
  ];

  const protectedRoutes: Array<{ path: string; method: string }> = [
    { path: "/auth/mfa/enroll", method: "post" },
    { path: "/auth/mfa/verify", method: "post" },
    { path: "/auth/me", method: "get" },
    { path: "/auth/mfa-protected", method: "get" },
    { path: "/auth/admin", method: "get" },
    { path: "/auth/rbac/roles", method: "post" },
    { path: "/auth/rbac/roles", method: "get" },
    { path: "/auth/rbac/roles/{id}", method: "get" },
    { path: "/auth/rbac/roles/{id}", method: "patch" },
    { path: "/auth/rbac/roles/{id}", method: "delete" },
    { path: "/auth/rbac/permissions", method: "post" },
    { path: "/auth/rbac/permissions", method: "get" },
    { path: "/auth/rbac/users/{userId}/roles", method: "post" },
    { path: "/auth/rbac/users/{userId}/roles/{roleId}", method: "delete" },
    { path: "/auth/rbac/users/{userId}/roles", method: "get" },
    { path: "/auth/rbac/users/{userId}/permissions", method: "post" },
    { path: "/auth/rbac/users/{userId}/permissions/{permissionId}", method: "delete" },
    { path: "/auth/rbac/users/{userId}/permissions", method: "get" },
  ];

  it.each(publicRoutes)(
    "exposes public route $method $path without bearerAuth",
    ({ path, method }) => {
      const op = operation(loadSpec(), path, method);
      expect(op.security).toEqual([]);
    }
  );

  it.each(protectedRoutes)(
    "exposes protected route $method $path with bearerAuth",
    ({ path, method }) => {
      const op = operation(loadSpec(), path, method);
      const security = op.security as Array<Record<string, unknown>>;
      expect(security).toEqual([{ bearerAuth: [] }]);
    }
  );

  it("provides shared structured-error responses per AppError taxonomy", () => {
    const spec = loadSpec();
    const responses = (spec.components as Record<string, unknown>).responses as
      | Record<string, unknown>
      | undefined;
    expect(responses).toBeDefined();
    for (const code of ["400", "401", "403", "404", "409", "500"]) {
      expect(responses?.[code], `missing shared error response ${code}`).toBeDefined();
    }
  });

  it("Error schema carries error, code, and optional details", () => {
    const spec = loadSpec();
    const schemas = (spec.components as Record<string, unknown>).schemas as
      | Record<string, unknown>
      | undefined;
    expect(schemas).toBeDefined();
    const error = schemas?.Error as Record<string, unknown> | undefined;
    expect(error).toBeDefined();
    const props = (error?.properties as Record<string, unknown>) ?? {};
    expect(props.error).toBeDefined();
    expect(props.code).toBeDefined();
    expect(props.details).toBeDefined();
  });
});

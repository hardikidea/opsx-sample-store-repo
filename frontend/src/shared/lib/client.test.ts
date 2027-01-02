import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { TokenStorage } from "../../features/auth";
import { ApiClient, ApiError, formatApiError } from "./client";

const BASE_URL = "http://localhost:3000";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ApiClient", () => {
  let fetchMock: ReturnType<typeof vi.spyOn>;
  let storage: TokenStorage;
  let onRefreshFailure: () => void;

  beforeEach(() => {
    localStorage.clear();
    storage = TokenStorage.createNull();
    onRefreshFailure = vi.fn();
    fetchMock = vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it("attaches Bearer token from storage on each request", async () => {
    storage.setAccessToken("access-token-1");
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });
    await client.get<{ ok: boolean }>("/auth/me");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer access-token-1",
    });
  });

  it("omits Authorization header when no token is stored", async () => {
    fetchMock.mockResolvedValue(json(200, { ok: true }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });
    await client.get<{ ok: boolean }>("/auth/me");

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).not.toHaveProperty("Authorization");
  });

  it("retries once on 401 after refreshing the access token", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(200, { accessToken: "access-token-2" }))
      .mockResolvedValueOnce(json(200, { id: "user-1" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });
    const result = await client.get<{ id: string }>("/auth/me");

    expect(result).toEqual({ id: "user-1" });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const [firstUrl, firstInit] = fetchMock.mock.calls[0];
    expect(String(firstUrl)).toBe(`${BASE_URL}/auth/me`);
    expect(firstInit?.headers).toMatchObject({
      Authorization: "Bearer access-token-1",
    });

    const [refreshUrl, refreshInit] = fetchMock.mock.calls[1];
    expect(String(refreshUrl)).toBe(`${BASE_URL}/auth/refresh`);
    expect(refreshInit?.method).toBe("POST");
    expect(refreshInit?.body).toBe(JSON.stringify({ refreshToken: "refresh-token-1" }));

    const [retryUrl, retryInit] = fetchMock.mock.calls[2];
    expect(String(retryUrl)).toBe(`${BASE_URL}/auth/me`);
    expect(retryInit?.headers).toMatchObject({
      Authorization: "Bearer access-token-2",
    });
    expect(storage.getAccessToken()).toBe("access-token-2");
  });

  it("dedupes concurrent 401s to a single refresh", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(200, { accessToken: "access-token-2" }))
      .mockResolvedValueOnce(json(200, { id: "user-1" }))
      .mockResolvedValueOnce(json(200, { id: "user-2" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });
    const [a, b] = await Promise.all([
      client.get<{ id: string }>("/auth/me"),
      client.get<{ id: string }>("/auth/roles"),
    ]);

    expect(a).toEqual({ id: "user-1" });
    expect(b).toEqual({ id: "user-2" });
    // One refresh for two concurrent 401s
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("clears storage and notifies on refresh failure", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(401, { error: "refresh failed" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.get<{ id: string }>("/auth/me")).rejects.toBeInstanceOf(
      Error
    );

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(onRefreshFailure).toHaveBeenCalledTimes(1);
  });

  it("throws ApiError carrying the status for non-401 failures", async () => {
    fetchMock.mockResolvedValue(json(409, { error: "role already exists" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.post("/rbac/roles", { name: "dup" })).rejects.toMatchObject(
      { status: 409 }
    );
  });

  it("calls patch and delete with Bearer token", async () => {
    storage.setAccessToken("access-token-1");
    fetchMock
      .mockResolvedValueOnce(json(200, { ok: true }))
      .mockResolvedValueOnce(json(200, { ok: true }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });
    await client.patch<{ ok: boolean }>("/rbac/roles/r1", { name: "x" });
    await client.delete<{ ok: boolean }>("/rbac/roles/r1");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, patchInit] = fetchMock.mock.calls[0];
    expect(patchInit?.method).toBe("PATCH");
    const [, deleteInit] = fetchMock.mock.calls[1];
    expect(deleteInit?.method).toBe("DELETE");
    expect(patchInit?.headers).toMatchObject({
      Authorization: "Bearer access-token-1",
    });
    expect(deleteInit?.headers).toMatchObject({
      Authorization: "Bearer access-token-1",
    });
  });

  it("401 without a refresh token clears storage and notifies", async () => {
    storage.setAccessToken("access-token-1");
    // no refresh token stored
    fetchMock.mockResolvedValueOnce(json(401, { error: "invalid token" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.get<{ id: string }>("/auth/me")).rejects.toBeInstanceOf(
      Error
    );

    expect(fetchMock).toHaveBeenCalledTimes(1); // no refresh attempt
    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(onRefreshFailure).toHaveBeenCalledTimes(1);
  });

  it("400 returns ApiError with status 400", async () => {
    fetchMock.mockResolvedValue(json(400, { error: "name is required" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.post("/rbac/roles", { name: "" })).rejects.toMatchObject(
      { status: 400 }
    );
  });

  it("refresh returning 401 fails and clears storage", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(401, { error: "refresh rejected" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.get<{ id: string }>("/auth/me")).rejects.toBeInstanceOf(
      Error
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(onRefreshFailure).toHaveBeenCalledTimes(1);
  });

  it("refresh returning a body without an access token fails and clears storage", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(200, { refreshToken: "new-refresh" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.get<{ id: string }>("/auth/me")).rejects.toBeInstanceOf(
      Error
    );

    expect(storage.getAccessToken()).toBeNull();
    expect(storage.getRefreshToken()).toBeNull();
    expect(onRefreshFailure).toHaveBeenCalledTimes(1);
  });

  it("retry after refresh also returns 401 throws without another refresh", async () => {
    storage.setAccessToken("access-token-1");
    storage.setRefreshToken("refresh-token-1");
    fetchMock
      .mockResolvedValueOnce(json(401, { error: "invalid token" }))
      .mockResolvedValueOnce(json(200, { accessToken: "access-token-2" }))
      .mockResolvedValueOnce(json(401, { error: "still invalid" }));

    const client = ApiClient.create(BASE_URL, { storage, onRefreshFailure });

    await expect(client.get<{ id: string }>("/auth/me")).rejects.toBeInstanceOf(
      Error
    );

    // One refresh only; the retried 401 is not retried again.
    // The final throw does NOT clear storage or notify (only refresh failure does).
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(storage.getAccessToken()).toBe("access-token-2");
    expect(storage.getRefreshToken()).toBe("refresh-token-1");
    expect(onRefreshFailure).not.toHaveBeenCalled();
  });
});

describe("ApiError", () => {
  it("carries status, message, and code", () => {
    const err = new ApiError(409, "Already exists.", "CONFLICT");
    expect(err.status).toBe(409);
    expect(err.message).toBe("Already exists.");
    expect(err.code).toBe("CONFLICT");
    expect(err).toBeInstanceOf(Error);
  });

  it("defaults code to undefined when not provided", () => {
    const err = new ApiError(500, "boom");
    expect(err.code).toBeUndefined();
  });
});

describe("formatApiError", () => {
  it("prefers a stable code over the status-based fallback", () => {
    const err = new ApiError(500, "unexpected", "INTERNAL_ERROR");
    const result = formatApiError(err, "Something went wrong");
    expect(result).toEqual({ message: "Server error. Try again later." });
  });

  it("maps a code to a user-facing message regardless of status", () => {
    const err = new ApiError(400, "duplicate", "CONFLICT");
    const result = formatApiError(err, "fallback");
    expect(result).toEqual({ message: "Already exists." });
  });

  it("uses the status-based map when no code is present", () => {
    const err = new ApiError(404, "not found");
    const result = formatApiError(err, "fallback");
    expect(result).toEqual({ message: "Not found." });
  });

  it("falls back to the provided fallback for unknown statuses", () => {
    const err = new ApiError(418, "teapot");
    const result = formatApiError(err, "fallback");
    expect(result).toEqual({ message: "fallback" });
  });

  it("returns details for 400 so screens can render per-field messages", () => {
    const details = [{ path: ["email"], message: "Invalid email address" }];
    const err = new ApiError(400, "validation failed", "VALIDATION_ERROR");
    (err as { details?: unknown }).details = details;
    const result = formatApiError(err, "fallback");
    expect(result).toEqual({ message: "Invalid input.", details });
  });

  it("treats non-ApiError values as fallback", () => {
    const result = formatApiError(new Error("boom"), "fallback");
    expect(result).toEqual({ message: "fallback" });
  });
});

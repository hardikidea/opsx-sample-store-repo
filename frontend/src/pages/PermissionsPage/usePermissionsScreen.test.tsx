import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiClient } from "../../shared/lib/client";
import { usePermissionsScreen } from "./usePermissionsScreen";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const submitEvent = { preventDefault: () => {} } as unknown as React.FormEvent;

describe("usePermissionsScreen", () => {
  let client: ApiClient;

  beforeEach(() => {
    localStorage.clear();
    client = ApiClient.createNull();
    vi.spyOn(client, "post");
    vi.spyOn(client, "get");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates required fields on change: sets error when empty, clears when valid", () => {
    client.respondWith("POST", "/rbac/permissions", json(201, { permission: { id: "p1", key: "k", resource: "r", action: "a" } }));
    const { result } = renderHook(() => usePermissionsScreen(client));
    act(() => {
      result.current.setValue("key", "");
    });
    expect(result.current.formState.errors.key).toBe("Key is required");
    act(() => {
      result.current.setValue("key", "roles:write");
    });
    expect(result.current.formState.errors.key).toBeUndefined();
  });

  it("invalid submit does not call client.post and populates field errors", async () => {
    client.respondWith("POST", "/rbac/permissions", json(201, { permission: { id: "p1", key: "k", resource: "r", action: "a" } }));
    const { result } = renderHook(() => usePermissionsScreen(client));
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(client.post).not.toHaveBeenCalled();
    expect(result.current.formState.errors.key).toBe("Key is required");
    expect(result.current.formState.errors.resource).toBe("Resource is required");
    expect(result.current.formState.errors.action).toBe("Action is required");
  });

  it("valid submit calls client.post with the form values, then resets", async () => {
    client.respondWith("POST", "/rbac/permissions", json(201, { permission: { id: "p1", key: "k", resource: "r", action: "a" } }));
    const { result } = renderHook(() => usePermissionsScreen(client));
    act(() => {
      result.current.setValue("key", "roles:write");
      result.current.setValue("resource", "roles");
      result.current.setValue("action", "write");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith("/rbac/permissions", {
      key: "roles:write",
      resource: "roles",
      action: "write",
      scope: "",
      description: "",
    });
    expect(result.current.register("key").value).toBe("");
    expect(result.current.register("resource").value).toBe("");
  });

  it("maps server 400 details to per-field errors", async () => {
    const details = [{ path: ["key"], message: "key is taken" }];
    client.respondWith("POST", "/rbac/permissions", json(400, {
      error: "validation failed",
      code: "VALIDATION_ERROR",
      details,
    }));
    const { result } = renderHook(() => usePermissionsScreen(client));
    act(() => {
      result.current.setValue("key", "roles:write");
      result.current.setValue("resource", "roles");
      result.current.setValue("action", "write");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Invalid input.");
    expect(result.current.formState.errors.key).toBe("key is taken");
  });

  it("keeps a non-400 error form-level", async () => {
    client.respondWith("POST", "/rbac/permissions", json(500, { error: "boom" }));
    const { result } = renderHook(() => usePermissionsScreen(client));
    act(() => {
      result.current.setValue("key", "roles:write");
      result.current.setValue("resource", "roles");
      result.current.setValue("action", "write");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Server error. Try again later.");
    expect(result.current.formState.errors.key).toBeUndefined();
  });
});

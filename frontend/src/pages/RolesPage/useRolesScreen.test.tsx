import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { ApiClient } from "../../shared/lib/client";
import { useRolesScreen } from "./useRolesScreen";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const submitEvent = { preventDefault: () => {} } as unknown as React.FormEvent;

describe("useRolesScreen", () => {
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

  it("validates name on change: sets error when empty, clears when valid", () => {
    client.respondWith("POST", "/rbac/roles", json(201, { role: { id: "r1", name: "admin" } }));
    const { result } = renderHook(() => useRolesScreen(client));
    act(() => {
      result.current.setValue("name", "");
    });
    expect(result.current.formState.errors.name).toBe("Name is required");
    act(() => {
      result.current.setValue("name", "admin");
    });
    expect(result.current.formState.errors.name).toBeUndefined();
  });

  it("invalid submit does not call client.post and populates field errors", async () => {
    client.respondWith("POST", "/rbac/roles", json(201, { role: { id: "r1", name: "admin" } }));
    const { result } = renderHook(() => useRolesScreen(client));
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(client.post).not.toHaveBeenCalled();
    expect(result.current.formState.errors.name).toBe("Name is required");
  });

  it("valid submit calls client.post with name and description, then resets the form", async () => {
    client.respondWith("POST", "/rbac/roles", json(201, { role: { id: "r1", name: "admin" } }));
    const { result } = renderHook(() => useRolesScreen(client));
    act(() => {
      result.current.setValue("name", "admin");
      result.current.setValue("description", "Administrator");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith("/rbac/roles", {
      name: "admin",
      description: "Administrator",
    });
    expect(result.current.register("name").value).toBe("");
    expect(result.current.register("description").value).toBe("");
  });

  it("maps server 400 details to per-field errors", async () => {
    const details = [{ path: ["name"], message: "name is taken" }];
    client.respondWith("POST", "/rbac/roles", json(400, {
      error: "validation failed",
      code: "VALIDATION_ERROR",
      details,
    }));
    const { result } = renderHook(() => useRolesScreen(client));
    act(() => {
      result.current.setValue("name", "admin");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Invalid input.");
    expect(result.current.formState.errors.name).toBe("name is taken");
  });

  it("keeps a non-400 error form-level", async () => {
    client.respondWith("POST", "/rbac/roles", json(500, { error: "boom" }));
    const { result } = renderHook(() => useRolesScreen(client));
    act(() => {
      result.current.setValue("name", "admin");
    });
    await act(async () => {
      await result.current.handleSubmit(submitEvent);
    });
    expect(result.current.error).toBe("Server error. Try again later.");
    expect(result.current.formState.errors.name).toBeUndefined();
  });
});

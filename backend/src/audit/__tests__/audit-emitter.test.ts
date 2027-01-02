import { describe, it, expect } from "vitest";
import { AuditEmitter, createNullAuditEmitter, type AuditEvent } from "../audit-emitter.js";
import { Logger } from "../../infrastructure/logger.js";

function auditEvent(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    event: "auth.login",
    actorId: "user-1",
    actorEmail: "alice@example.com",
    action: "login",
    resource: "auth",
    resourceId: "user-1",
    outcome: "success",
    metadata: {},
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

describe("AuditEmitter", () => {
  it("emits the event as structured JSON", () => {
    const events: AuditEvent[] = [];
    const emitter = AuditEmitter.createNull({ events });
    emitter.emit(auditEvent({ event: "auth.login" }));

    expect(events).toHaveLength(1);
    const emitted = events[0]!;
    expect(emitted).toMatchObject({
      event: "auth.login",
      actorId: "user-1",
      actorEmail: "alice@example.com",
      action: "login",
      resource: "auth",
      resourceId: "user-1",
      outcome: "success",
      metadata: {},
    });
    expect(new Date(emitted.timestamp).toISOString()).toBe(emitted.timestamp);
  });

  it("create() emits without throwing (fail-safe)", () => {
    const emitter = AuditEmitter.create(Logger.createNull());
    expect(() => emitter.emit(auditEvent())).not.toThrow();
  });

  it("createNull() never throws and drops events", () => {
    const emitter = AuditEmitter.createNull();
    expect(() => emitter.emit(auditEvent())).not.toThrow();
    expect(() => emitter.emit(auditEvent({ event: "auth.logout" }))).not.toThrow();
  });

  it("createNullAuditEmitter() returns a working emitter", () => {
    const emitter = createNullAuditEmitter();
    expect(emitter).toBeDefined();
    expect(() => emitter.emit(auditEvent({ event: "auth.login" }))).not.toThrow();
  });

  it("emit does not throw and records nothing when JSON.stringify fails", () => {
    const circular: Record<string, unknown> = {
      self: undefined as unknown as Record<string, unknown>,
    };
    circular.self = circular;
    const bigint = { value: BigInt(123) };
    const events: AuditEvent[] = [];
    const emitter = AuditEmitter.createNull({ events });
    const base: AuditEvent = {
      event: "auth.login",
      actorId: "user-1",
      actorEmail: "alice@example.com",
      action: "login",
      resource: "auth",
      resourceId: "user-1",
      outcome: "success",
      metadata: {},
      timestamp: new Date().toISOString(),
    };
    expect(() => emitter.emit({ ...base, metadata: circular })).not.toThrow();
    expect(() => emitter.emit({ ...base, event: "auth.logout", metadata: bigint })).not
      .toThrow();
    expect(events).toHaveLength(0);
  });
});

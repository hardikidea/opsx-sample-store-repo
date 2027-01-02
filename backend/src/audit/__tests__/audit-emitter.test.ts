import { describe, it, expect } from "vitest";
import { AuditEmitter, type AuditEvent } from "../audit-emitter.js";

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
    const emitter = AuditEmitter.create();
    expect(() => emitter.emit(auditEvent())).not.toThrow();
  });

  it("createNull() never throws and drops events", () => {
    const emitter = AuditEmitter.createNull();
    expect(() => emitter.emit(auditEvent())).not.toThrow();
    expect(() => emitter.emit(auditEvent({ event: "auth.logout" }))).not.toThrow();
  });
});

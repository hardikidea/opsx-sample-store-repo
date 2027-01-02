import { describe, it, expect } from "vitest";
import { AuditEmitter, type AuditEvent } from "../audit-emitter.js";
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
    const emitter = AuditEmitter.create();
    expect(() => emitter.emit(auditEvent())).not.toThrow();
  });

  it("create() forwards the serialized event to the provided logger", () => {
    const captured: string[] = [];
    const logger = {
      info: (msg: string) => captured.push(msg),
      warn: () => {},
      error: () => {},
    } as unknown as Logger;
    const emitter = AuditEmitter.create(logger);
    emitter.emit(auditEvent({ event: "auth.login" }));
    expect(captured).toHaveLength(1);
    expect(JSON.parse(captured[0]!)).toMatchObject({ event: "auth.login" });
  });

  it("createNull() never throws and drops events", () => {
    const emitter = AuditEmitter.createNull();
    expect(() => emitter.emit(auditEvent())).not.toThrow();
    expect(() => emitter.emit(auditEvent({ event: "auth.logout" }))).not.toThrow();
  });
});

import { Logger } from "../infrastructure/logger.js";

export interface AuditEvent {
  readonly event: string;
  readonly actorId: string | null;
  readonly actorEmail: string | null;
  readonly action: string;
  readonly resource: string;
  readonly resourceId: string | null;
  readonly outcome: "success" | "failure";
  readonly metadata: Record<string, unknown>;
  readonly timestamp: string;
}

export class AuditEmitter {
  private readonly _log: (msg: string) => void;

  private constructor(log: (msg: string) => void) {
    this._log = log;
  }

  static create(logger: Logger = Logger.create()): AuditEmitter {
    return new AuditEmitter((msg) => logger.info(msg));
  }

  static createNull(options: { events?: AuditEvent[] } = {}): AuditEmitter {
    const events = options.events ?? [];
    return new AuditEmitter((msg) => {
      try {
        events.push(JSON.parse(msg) as AuditEvent);
      } catch {
        // fail-safe: a malformed payload never breaks the emitter
      }
    });
  }

  emit(event: AuditEvent): void {
    try {
      this._log(JSON.stringify(event));
    } catch {
      // fail-safe: audit logging must never break the request
    }
  }
}

export function createAuditEmitter(): AuditEmitter {
  return AuditEmitter.create();
}

export function createNullAuditEmitter(): AuditEmitter {
  return AuditEmitter.createNull();
}

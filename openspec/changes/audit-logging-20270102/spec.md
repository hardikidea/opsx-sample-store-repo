# Spec: Audit logging

## AuditEvent interface

export interface AuditEvent {
  readonly event: string;           // e.g. "auth.login", "rbac.role.create"
  readonly actorId: string | null;  // user id or null for unauthenticated
  readonly actorEmail: string | null;
  readonly action: string;
  readonly resource: string;
  readonly resourceId: string | null;
  readonly outcome: "success" | "failure";
  readonly metadata: Record<string, unknown>;
  readonly timestamp: string;       // ISO 8601
}

## AuditEmitter interface

export interface AuditEmitter {
  emit(event: AuditEvent): void;    // never throws
}

## AuditEmitter factories

export declare function createAuditEmitter(): AuditEmitter;
export declare function createNullAuditEmitter(): AuditEmitter;

## Event names

- auth.login
- auth.logout
- auth.register
- auth.password-reset-request
- auth.password-reset-confirm
- auth.mfa-enroll
- auth.mfa-verify
- rbac.role.create
- rbac.role.update
- rbac.role.delete
- rbac.permission.create
- rbac.permission.update
- rbac.permission.delete
- rbac.role-permission.grant
- rbac.role-permission.revoke
- rbac.user-role.grant
- rbac.user-role.revoke
- rbac.user-permission.grant
- rbac.user-permission.revoke
- rate-limit.exceeded

## PII guard

metadata must never contain passwords, tokens, secrets, or refresh tokens.

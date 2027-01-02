# Spec: Structured error handling — beyond generic 500 catch-all

## Status
specified

## Source
- proposal.md: openspec/changes/structured-error-handling-20270102/proposal.md

## Contracts

### Backend error taxonomy
class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  constructor(message: string, statusCode: number, code: string);
}

class ValidationError extends AppError {
  readonly details: { path: string[]; message: string }[];
  constructor(message: string, details: { path: string[]; message: string }[]);
}  // statusCode 400, code "VALIDATION_ERROR"

class UnauthorizedError extends AppError {}  // statusCode 401, code "UNAUTHORIZED"
class ForbiddenError extends AppError {}  // statusCode 403, code "FORBIDDEN"
class NotFoundError extends AppError {}  // statusCode 404, code "NOT_FOUND"
class ConflictError extends AppError {}  // statusCode 409, code "CONFLICT"
class InternalError extends AppError {}  // statusCode 500, code "INTERNAL_ERROR"

### Backend error handler response shape
// Expected domain error (err instanceof AppError):
res.status(err.statusCode).json({ error: err.message, code: err.code, ...(err.details ? { details: err.details } : {}) });
// Unexpected error (not AppError):
res.status(500).json({ error: "internal server error", code: "INTERNAL_ERROR" });
// Stack/internal detail never included in the response body; logged server-side only.

### Validation middleware contract
throw new ValidationError("validation failed", details);  // details from Zod issues

### Frontend ApiError
class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, message: string, code?: string);
}

// Parsed from response body { error, code, ...details } when present.

### Frontend formatApiError contract
function formatApiError(err: unknown, fallback: string): { message: string; details?: { path: string[]; message: string }[] };
// Prefers err.code when present (stable server-provided code), then status-based map,
// then fallback. For 400, includes details for per-field rendering.

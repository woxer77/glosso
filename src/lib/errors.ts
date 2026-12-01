export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = "INTERNAL_ERROR",
    public readonly details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized access") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Access forbidden", code = "FORBIDDEN", details?: unknown) {
    super(message, 403, code, details);
  }
}

export class EmailNotVerifiedError extends ForbiddenError {
  constructor(message = "Please verify your email address before signing in", details?: unknown) {
    super(message, "EMAIL_NOT_VERIFIED", details);
  }
}

export class InvalidOrExpiredTokenError extends AppError {
  constructor(
    message = "Verification or reset token is invalid or has expired",
    statusCode: 400 | 410 = 400,
    code: "INVALID_TOKEN" | "TOKEN_EXPIRED" = "INVALID_TOKEN"
  ) {
    super(message, statusCode, code);
  }
}

export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists") {
    super(message, 409, "CONFLICT");
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Validation failed",
    details?: unknown,
    code = "VALIDATION_ERROR"
  ) {
    super(message, 422, code, details);
  }
}

export class BatchLimitExceededError extends ValidationError {
  constructor(
    message = "A vocabulary batch can contain at most 15 items",
    details?: unknown
  ) {
    super(message, details, "BATCH_LIMIT_EXCEEDED");
  }
}

export class AudioPayloadTooLargeError extends AppError {
  constructor(message = "Audio file size exceeds the 10 MB limit", details?: unknown) {
    super(message, 413, "PAYLOAD_TOO_LARGE", details);
  }
}

export class UnsupportedAudioTypeError extends ValidationError {
  constructor(message = "Unsupported audio file type", details?: unknown) {
    super(message, details);
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message: string, details?: unknown) {
    super(`External service ${service} failed: ${message}`, 502, "EXTERNAL_SERVICE_ERROR", details);
  }
}

export class TtsUnavailableError extends ExternalServiceError {
  constructor(message = "All TTS providers are unavailable", details?: unknown) {
    super("TTS", message, details);
  }
}

export class RateLimitError extends AppError {
  constructor(
    message = "Too many requests",
    public readonly retryAfterSeconds: number = 60
  ) {
    super(message, 429, "RATE_LIMIT_EXCEEDED", { retryAfterSeconds });
  }
}

export function formatErrorResponse(error: unknown) {
  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      body: {
        error: error.message,
        code: error.code,
        details: error.details,
      },
    };
  }

  const message = error instanceof Error ? error.message : "Internal Server Error";
  return {
    status: 500,
    body: {
      error: message,
      code: "INTERNAL_ERROR",
    },
  };
}

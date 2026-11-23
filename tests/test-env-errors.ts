import assert from "node:assert/strict";
import { validateEnv } from "../src/lib/env";
import {
  AppError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  ExternalServiceError,
  formatErrorResponse,
} from "../src/lib/errors";

function testErrors() {
  const unauthorized = new UnauthorizedError();
  assert.equal(unauthorized.statusCode, 401);
  assert.equal(unauthorized.code, "UNAUTHORIZED");

  const forbidden = new ForbiddenError();
  assert.equal(forbidden.statusCode, 403);
  assert.equal(forbidden.code, "FORBIDDEN");

  const notFound = new NotFoundError("Course");
  assert.equal(notFound.statusCode, 404);
  assert.equal(notFound.code, "NOT_FOUND");
  assert.equal(notFound.message, "Course not found");

  const conflict = new ConflictError("Course already enrolled");
  assert.equal(conflict.statusCode, 409);
  assert.equal(conflict.code, "CONFLICT");

  const validation = new ValidationError("Invalid YouTube URL", { field: "url" });
  assert.equal(validation.statusCode, 422);
  assert.equal(validation.code, "VALIDATION_ERROR");
  assert.deepEqual(validation.details, { field: "url" });

  const external = new ExternalServiceError("DeepL", "Service Unavailable");
  assert.equal(external.statusCode, 502);
  assert.equal(external.code, "EXTERNAL_SERVICE_ERROR");
  assert.match(external.message, /DeepL/);

  const formatted = formatErrorResponse(validation);
  assert.equal(formatted.status, 422);
  assert.equal(formatted.body.code, "VALIDATION_ERROR");

  const formattedUnknown = formatErrorResponse(new Error("Unexpected crash"));
  assert.equal(formattedUnknown.status, 500);
  assert.equal(formattedUnknown.body.code, "INTERNAL_ERROR");

  console.log("✔ Error taxonomy test passed");
}

function testEnvValidation() {
  // Test with invalid / empty env
  assert.throws(
    () => {
      validateEnv({} as unknown as NodeJS.ProcessEnv);
    },
    (err: Error) => {
      assert.match(err.message, /DATABASE_URL is required/);
      assert.match(err.message, /JWT_SECRET is required/);
      return true;
    }
  );

  // Test with short secret
  assert.throws(
    () => {
      validateEnv({
        DATABASE_URL: "postgresql://localhost",
        JWT_SECRET: "short",
      } as unknown as NodeJS.ProcessEnv);
    },
    (err: Error) => {
      assert.match(err.message, /JWT_SECRET must be at least 32 characters long/);
      return true;
    }
  );

  // Test with current loaded env from .env
  const valid = validateEnv(process.env);
  assert.ok(valid.DATABASE_URL);
  assert.ok(valid.JWT_SECRET.length >= 32);
  assert.equal(valid.PORT, 3000);

  console.log("✔ Environment validation test passed");
}

try {
  testErrors();
  testEnvValidation();
  console.log("All T-02 verification tests succeeded!");
} catch (error) {
  console.error("Test failed:", error);
  process.exit(1);
}

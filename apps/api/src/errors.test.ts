import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { AppError, Errors } from "./errors";
import { Env, Variables } from "./types";

describe("Global Error Handling & AppError", () => {
  it("should create AppError with proper fields", () => {
    const error = new AppError("TEST_ERROR", "This is a test", 400);
    expect(error.code).toBe("TEST_ERROR");
    expect(error.message).toBe("This is a test");
    expect(error.statusCode).toBe(400);
  });

  it("should create correct unauthorized error through factory helper", () => {
    const error = Errors.unauthorized("Access denied");
    expect(error.code).toBe("UNAUTHORIZED");
    expect(error.message).toBe("Access denied");
    expect(error.statusCode).toBe(401);
  });

  it("should create correct notFound error through factory helper", () => {
    const error = Errors.notFound("Item not found");
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("Item not found");
    expect(error.statusCode).toBe(404);
  });

  it("should create correct limitExceeded error through factory helper", () => {
    const error = Errors.limitExceeded("Monthly document limit reached");
    expect(error.code).toBe("LIMIT_EXCEEDED");
    expect(error.message).toBe("Monthly document limit reached");
    expect(error.statusCode).toBe(429);
  });
});

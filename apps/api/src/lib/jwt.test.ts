import { describe, it, expect } from "vitest";
import { signToken, verifyToken } from "./jwt";
import { JwtPayload } from "@doculens/shared";

describe("JWT Utilities", () => {
  const secret = "test-secret-key-1234567890-test-secret-key";

  it("should sign a token and return a valid 3-part JWT string", async () => {
    const payload: JwtPayload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };

    const token = await signToken(payload, secret);
    expect(token).toBeTypeOf("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("should successfully verify a valid signed token and return the payload", async () => {
    const payload: JwtPayload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };

    const token = await signToken(payload, secret);
    const verified = await verifyToken(token, secret);

    expect(verified.sub).toBe(payload.sub);
    expect(verified.email).toBe(payload.email);
    expect(verified.plan).toBe(payload.plan);
    expect(verified.exp).toBe(payload.exp);
  });

  it("should throw an error if verifying a tampered token", async () => {
    const payload: JwtPayload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) + 3600,
    };

    const token = await signToken(payload, secret);
    const tamperedToken = token + "tampered";

    await expect(verifyToken(tamperedToken, secret)).rejects.toThrow();
  });

  it("should throw an error if verifying an expired token", async () => {
    const payload: JwtPayload = {
      sub: "user-123",
      email: "test@doculens.com",
      plan: "pro",
      exp: Math.floor(Date.now() / 1000) - 60, // expired 1 minute ago
    };

    const token = await signToken(payload, secret);
    await expect(verifyToken(token, secret)).rejects.toThrow();
  });
});

import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./crypto";

describe("Password Cryptography Utilities", () => {
  it("should hash a password into a saltHex:hashHex format", async () => {
    const password = "my-secure-password";
    const hashed = await hashPassword(password);

    expect(hashed).toBeTypeOf("string");
    const parts = hashed.split(":");
    expect(parts.length).toBe(2);
    
    const [saltHex, hashHex] = parts;
    expect(saltHex).toHaveLength(32); // 16 bytes salt = 32 hex chars
    expect(hashHex).toHaveLength(64); // 32 bytes hash = 64 hex chars
  });

  it("should return true for a correct password verification", async () => {
    const password = "my-secure-password";
    const hashed = await hashPassword(password);

    const isValid = await verifyPassword(password, hashed);
    expect(isValid).toBe(true);
  });

  it("should return false for an incorrect password verification", async () => {
    const password = "my-secure-password";
    const wrongPassword = "wrong-password";
    const hashed = await hashPassword(password);

    const isValid = await verifyPassword(wrongPassword, hashed);
    expect(isValid).toBe(false);
  });

  it("should generate different hashes for the same password on multiple calls due to unique random salts", async () => {
    const password = "my-secure-password";
    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    expect(hash1).not.toBe(hash2);
    
    // Both should still verify correctly
    expect(await verifyPassword(password, hash1)).toBe(true);
    expect(await verifyPassword(password, hash2)).toBe(true);
  });
});

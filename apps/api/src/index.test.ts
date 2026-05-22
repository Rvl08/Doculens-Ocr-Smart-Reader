import { describe, it, expect } from "vitest";
import app from "./index";

describe("Doculens API Entry & Error Handling", () => {
  it("should return Hello Hono! on GET /", async () => {
    const res = await app.request("/");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Hello Hono!");
  });

  it("should return 404 NOT_FOUND for non-existent routes", async () => {
    const res = await app.request("/api/unknown-path");
    expect(res.status).toBe(404);
    const body = await res.json() as any;
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).toContain("not found");
  });
});


import { describe, it, expect } from "vitest";
import { Hono } from "hono";
import { corsMiddleware } from "./cors";

describe("CORS Middleware", () => {
  it("should handle preflight OPTIONS request from dev origin", async () => {
    const app = new Hono<{ Bindings: { CORS_ORIGIN: string } }>();
    app.use("*", corsMiddleware());
    app.get("/test", (c) => c.text("ok"));

    const res = await app.request(
      "/test",
      {
        method: "OPTIONS",
        headers: {
          "Origin": "http://localhost:3000",
          "Access-Control-Request-Method": "GET"
        }
      },
      {
        CORS_ORIGIN: "https://doculens.app"
      }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
    expect(res.headers.get("access-control-allow-methods")).toContain("GET");
    expect(res.headers.get("access-control-allow-headers")).toContain("Content-Type");
  });

  it("should allow requests from the CORS_ORIGIN env var", async () => {
    const app = new Hono<{ Bindings: { CORS_ORIGIN: string } }>();
    app.use("*", corsMiddleware());
    app.get("/test", (c) => c.text("ok"));

    const res = await app.request(
      "/test",
      {
        headers: {
          "Origin": "https://doculens.app"
        }
      },
      {
        CORS_ORIGIN: "https://doculens.app"
      }
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://doculens.app");
    expect(await res.text()).toBe("ok");
  });

  it("should not reflect origin for unauthorized origins", async () => {
    const app = new Hono<{ Bindings: { CORS_ORIGIN: string } }>();
    app.use("*", corsMiddleware());
    app.get("/test", (c) => c.text("ok"));

    const res = await app.request(
      "/test",
      {
        headers: {
          "Origin": "https://malicious.com"
        }
      },
      {
        CORS_ORIGIN: "https://doculens.app"
      }
    );

    // If unauthorized origin, it should not reflect it in access-control-allow-origin
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
});

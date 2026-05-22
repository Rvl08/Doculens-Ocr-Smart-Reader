import { MiddlewareHandler } from "hono";
import { Env } from "../types";

export const corsMiddleware = (): MiddlewareHandler<{ Bindings: Env }> => {
  return async (c, next) => {
    const origin = c.req.header("Origin") ?? "";
    const corsOrigin = (c.env?.CORS_ORIGIN ?? "").trim();

    const isAllowed =
      origin !== "" &&
      (origin === corsOrigin ||
        origin === "http://localhost:3000" ||
        (corsOrigin.includes("pages.dev") && origin.endsWith(".pages.dev")));

    // Handle preflight — return new Response directly with explicit Headers object
    if (c.req.method === "OPTIONS") {
      const h = new Headers();
      if (isAllowed) {
        h.set("Access-Control-Allow-Origin", origin);
        h.set("Access-Control-Allow-Credentials", "true");
      }
      h.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
      h.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
      h.set("Access-Control-Max-Age", "86400");
      return new Response(null, { status: 204, headers: h });
    }

    // For actual requests: set via c.header() BEFORE next() so Hono merges them into the response
    if (isAllowed) {
      c.header("Access-Control-Allow-Origin", origin);
      c.header("Access-Control-Allow-Credentials", "true");
    }

    await next();

    // c.header() is merged by Hono for c.json()/c.text() responses, but NOT for
    // raw `new Response(body, {...})` returns (e.g. R2 file streams). Apply directly.
    if (isAllowed && c.res) {
      c.res.headers.set("Access-Control-Allow-Origin", origin);
      c.res.headers.set("Access-Control-Allow-Credentials", "true");
    }
  };
};

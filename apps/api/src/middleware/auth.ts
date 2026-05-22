import { MiddlewareHandler } from "hono";
import { verify } from "hono/jwt";
import { Env, Variables } from "../types";

/**
 * Authentication middleware for Doculens API.
 * Validates the JWT Bearer token and verifies the session in Cloudflare KV.
 */
export const authMiddleware = (): MiddlewareHandler<{ Bindings: Env; Variables: Variables }> => {
  return async (c, next) => {
    const authHeader = c.req.header("Authorization");

    if (!authHeader) {
      return c.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authorization header is missing",
          },
        },
        401
      );
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
      return c.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authorization header must use Bearer scheme",
          },
        },
        401
      );
    }

    const token = parts[1];
    let payload;

    try {
      payload = await verify(token, c.env.JWT_SECRET, "HS256");
    } catch (err) {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_TOKEN",
            message: "Token is invalid, malformed, or expired",
          },
        },
        401
      );
    }

    if (!payload || !payload.sub) {
      return c.json(
        {
          success: false,
          error: {
            code: "INVALID_TOKEN",
            message: "Token payload is invalid",
          },
        },
        401
      );
    }

    const userId = payload.sub as string;

    // Verify session existence in KV store
    let session;
    try {
      session = await c.env.KV.get(`session:${userId}`);
    } catch (err) {
      // In case KV access fails, treat it as expired session to fail safe
      session = null;
    }

    if (!session) {
      return c.json(
        {
          success: false,
          error: {
            code: "SESSION_EXPIRED",
            message: "User session has expired or does not exist",
          },
        },
        401
      );
    }

    // Set variables in Hono context
    c.set("userId", userId);
    c.set("userPlan", (payload.plan as "free" | "pro" | "business") || "free");

    await next();
  };
};

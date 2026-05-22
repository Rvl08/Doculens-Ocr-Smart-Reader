import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { RegisterSchema, LoginSchema, JwtPayload } from "@doculens/shared";
import { Env, Variables } from "../types";
import { hashPassword, verifyPassword } from "../lib/crypto";
import { signToken } from "../lib/jwt";
import { getUserByEmail, getUserById, insertUser, updateUser } from "../db/queries";
import { authMiddleware } from "../middleware/auth";
import { AppError, Errors } from "../errors";
import { checkRateLimit } from "../lib/rateLimit";
import { sendVerificationEmail } from "../lib/email";

export const authRouter = new Hono<{ Bindings: Env; Variables: Variables }>();

const RegisterRequestSchema = RegisterSchema.extend({
  turnstile_token: z.string().min(1, "Bot verification is required"),
});

const EMAIL_VERIFY_TTL = 24 * 60 * 60; // 24 hours

async function verifyTurnstileToken(secretKey: string, token: string, ip: string): Promise<boolean> {
  const form = new FormData();
  form.append("secret", secretKey);
  form.append("response", token);
  form.append("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    const data = await res.json() as { success: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/**
 * POST /api/auth/register
 * Creates a new account with rate limiting, Turnstile verification,
 * and sends an email verification link.
 */
authRouter.post(
  "/register",
  zValidator("json", RegisterRequestSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: result.error.errors[0]?.message || "Validation failed",
            details: result.error.errors,
          },
        },
        422
      );
    }
  }),
  async (c) => {
    const { email, password, name, turnstile_token } = c.req.valid("json");
    const kv = c.env.KV;
    const db = c.env.DB;

    const ip = c.req.header("CF-Connecting-IP") ?? c.req.header("X-Forwarded-For") ?? "unknown";

    // Rate limit: max 3 registrations per IP per hour
    const rateCheck = await checkRateLimit(kv, `reg:${ip}`, 3, 3600);
    if (!rateCheck.allowed) {
      throw new AppError(
        "RATE_LIMITED",
        "Too many registration attempts from your IP address. Please try again in 1 hour.",
        429
      );
    }

    // Turnstile verification (skip if secret key is not configured — e.g., local dev)
    if (c.env.TURNSTILE_SECRET_KEY) {
      const isHuman = await verifyTurnstileToken(c.env.TURNSTILE_SECRET_KEY, turnstile_token, ip);
      if (!isHuman) {
        throw new AppError("TURNSTILE_FAILED", "Bot verification failed. Please try again.", 403);
      }
    }

    const existingUser = await getUserByEmail(db, email);
    if (existingUser) {
      throw new AppError("EMAIL_EXISTS", "A user with this email address already exists.", 409);
    }

    const passwordHash = await hashPassword(password);
    const userId = crypto.randomUUID();

    const emailVerificationRequired = c.env.EMAIL_VERIFICATION_REQUIRED !== "false";

    await insertUser(db, {
      id: userId,
      email,
      name: name || null,
      avatar_url: null,
      password_hash: passwordHash,
      plan: "free",
      email_verified: emailVerificationRequired ? 0 : 1,
    });

    const message = emailVerificationRequired
      ? "Account created. Please check your email to verify your account."
      : "Account created successfully. You can now log in.";

    if (emailVerificationRequired) {
      const verifyToken = crypto.randomUUID();
      await kv.put(`verify_email:${verifyToken}`, userId, { expirationTtl: EMAIL_VERIFY_TTL });

      const verifyUrl = `${c.env.APP_URL}/auth/verify-email/?token=${verifyToken}`;
      try {
        await sendVerificationEmail(c.env.RESEND_API_KEY, c.env.RESEND_FROM_EMAIL, email, name || null, verifyUrl);
      } catch (err) {
        console.error("Failed to send verification email:", err);
      }
    }

    return c.json(
      {
        success: true,
        data: { id: userId, email, name: name || null, message },
      },
      201
    );
  }
);

/**
 * POST /api/auth/login
 * Validates credentials and issues a JWT. Blocks unverified accounts.
 */
authRouter.post(
  "/login",
  zValidator("json", LoginSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: result.error.errors[0]?.message || "Validation failed",
            details: result.error.errors,
          },
        },
        422
      );
    }
  }),
  async (c) => {
    const { email, password } = c.req.valid("json");
    const db = c.env.DB;
    const kv = c.env.KV;

    const user = await getUserByEmail(db, email);
    if (!user || !user.password_hash) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      throw new AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    const emailVerificationRequired = c.env.EMAIL_VERIFICATION_REQUIRED !== "false";
    if (emailVerificationRequired && !user.email_verified) {
      throw new AppError(
        "EMAIL_NOT_VERIFIED",
        "Please verify your email address before logging in. Check your inbox or request a new verification email.",
        403
      );
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      plan: user.plan || "free",
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    };

    const token = await signToken(payload, c.env.JWT_SECRET);

    await kv.put(`session:${user.id}`, JSON.stringify({ email: user.email, active: true }), {
      expirationTtl: 7 * 24 * 60 * 60,
    });

    return c.json(
      {
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            plan: user.plan,
          },
        },
      },
      200
    );
  }
);

/**
 * GET /api/auth/verify-email?token=xxx
 * Marks the user's email as verified and deletes the one-time token from KV.
 */
authRouter.get("/verify-email", async (c) => {
  const token = c.req.query("token");
  if (!token) {
    throw new AppError("VALIDATION_ERROR", "Verification token is required.", 422);
  }

  const userId = await c.env.KV.get(`verify_email:${token}`);
  if (!userId) {
    throw new AppError(
      "INVALID_TOKEN",
      "This verification link has expired or is invalid. Please request a new one.",
      400
    );
  }

  await updateUser(c.env.DB, userId, { email_verified: 1 });
  await c.env.KV.delete(`verify_email:${token}`);

  return c.json({ success: true, data: { message: "Email verified successfully. You can now log in." } }, 200);
});

/**
 * POST /api/auth/resend-verification
 * Sends a new verification email. Rate-limited to 3 sends per email per hour.
 */
authRouter.post(
  "/resend-verification",
  zValidator("json", z.object({ email: z.string().email("Invalid email address") }), (result, c) => {
    if (!result.success) {
      return c.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: result.error.errors[0]?.message || "Validation failed",
          },
        },
        422
      );
    }
  }),
  async (c) => {
    const { email } = c.req.valid("json");
    const kv = c.env.KV;
    const db = c.env.DB;

    // Rate limit: max 3 resend attempts per email per hour
    const rateCheck = await checkRateLimit(kv, `resend:${email}`, 3, 3600);
    if (!rateCheck.allowed) {
      throw new AppError(
        "RATE_LIMITED",
        "Too many resend attempts. Please wait 1 hour before trying again.",
        429
      );
    }

    const user = await getUserByEmail(db, email);

    // Always return 200 to avoid email enumeration
    if (!user || user.email_verified) {
      return c.json(
        { success: true, data: { message: "If this email is registered and unverified, a new link has been sent." } },
        200
      );
    }

    const verifyToken = crypto.randomUUID();
    await kv.put(`verify_email:${verifyToken}`, user.id, { expirationTtl: EMAIL_VERIFY_TTL });

    const verifyUrl = `${c.env.APP_URL}/auth/verify-email/?token=${verifyToken}`;
    try {
      await sendVerificationEmail(c.env.RESEND_API_KEY, c.env.RESEND_FROM_EMAIL, email, user.name || null, verifyUrl);
    } catch (err) {
      console.error("Failed to resend verification email:", err);
    }

    return c.json(
      { success: true, data: { message: "If this email is registered and unverified, a new link has been sent." } },
      200
    );
  }
);

/**
 * POST /api/auth/logout
 */
authRouter.post("/logout", authMiddleware(), async (c) => {
  const userId = c.get("userId");
  const kv = c.env.KV;

  if (userId) {
    await kv.delete(`session:${userId}`);
  }

  return c.json({ success: true, data: { message: "Logged out" } }, 200);
});

/**
 * GET /api/auth/me
 */
authRouter.get("/me", authMiddleware(), async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!userId) {
    throw Errors.unauthorized("User context not found.");
  }

  const user = await getUserById(db, userId);
  if (!user) {
    throw Errors.notFound("User profile was not found.", "USER_NOT_FOUND");
  }

  const { password_hash, ...profile } = user;

  return c.json({ success: true, data: profile }, 200);
});

/**
 * POST /api/auth/refresh
 */
authRouter.post("/refresh", authMiddleware(), async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const db = c.env.DB;
  const kv = c.env.KV;

  if (!userId) {
    throw Errors.unauthorized("User context not found.");
  }

  const user = await getUserById(db, userId);
  if (!user) {
    throw Errors.notFound("User not found.", "USER_NOT_FOUND");
  }

  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    plan: userPlan,
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
  };

  const token = await signToken(payload, c.env.JWT_SECRET);

  await kv.put(`session:${user.id}`, JSON.stringify({ email: user.email, active: true }), {
    expirationTtl: 7 * 24 * 60 * 60,
  });

  return c.json({ success: true, data: { token } }, 200);
});

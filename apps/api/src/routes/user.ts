import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { UpdateProfileSchema } from "@doculens/shared";
import { Env, Variables } from "../types";
import { getUserById, updateUser, getUsage } from "../db/queries";
import { authMiddleware } from "../middleware/auth";
import { Errors } from "../errors";

export const userRouter = new Hono<{ Bindings: Env; Variables: Variables }>();

userRouter.use("*", authMiddleware());

/**
 * GET /api/user/profile
 * Returns the current authenticated user's profile details.
 */
userRouter.get("/profile", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  const user = await getUserById(db, userId);
  if (!user) {
    throw Errors.notFound("User profile not found.", "USER_NOT_FOUND");
  }

  const { password_hash, ...profile } = user;

  return c.json({ success: true, data: profile }, 200);
});

/**
 * PUT /api/user/profile
 * Allows updating specific allowed profile fields like name or avatar_url.
 */
userRouter.put(
  "/profile",
  zValidator("json", UpdateProfileSchema, (result, c) => {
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
    const userId = c.get("userId");
    const db = c.env.DB;
    const body = c.req.valid("json");

    if (!userId) {
      throw Errors.unauthorized("User session not active");
    }

    const updateData: Record<string, string | null> = {};
    if (body.name !== undefined) {
      updateData.name = body.name;
    }
    if (body.avatar_url !== undefined) {
      updateData.avatar_url = body.avatar_url ?? null;
    }

    if (Object.keys(updateData).length > 0) {
      await updateUser(db, userId, updateData);
    }

    const updatedUser = await getUserById(db, userId);
    if (!updatedUser) {
      throw Errors.notFound("User profile not found after update.", "USER_NOT_FOUND");
    }

    const { password_hash, ...profile } = updatedUser;

    return c.json({ success: true, data: profile }, 200);
  }
);

/**
 * GET /api/user/usage
 * Retrieves monthly document usage tracking and remaining quota based on subscription plan.
 */
userRouter.get("/usage", async (c) => {
  const userId = c.get("userId");
  const plan = c.get("userPlan") || "free";
  const db = c.env.DB;

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  const period = new Date().toISOString().substring(0, 7);
  const usageRecord = await getUsage(db, userId, period);
  const documentsUsed = usageRecord ? usageRecord.documents_processed : 0;

  let documentsLimit: number | null = 10;
  if (plan === "pro") {
    documentsLimit = 200;
  } else if (plan === "business") {
    documentsLimit = null;
  }

  return c.json(
    {
      success: true,
      data: {
        documents_used: documentsUsed,
        documents_limit: documentsLimit,
        period,
        plan,
      },
    },
    200
  );
});

/**
 * GET /api/user/subscription
 * Returns the current plan details and feature entitlements for the authenticated user.
 */
userRouter.get("/subscription", async (c) => {
  const userId = c.get("userId");
  const plan = c.get("userPlan") || "free";
  const db = c.env.DB;

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  const user = await getUserById(db, userId);
  if (!user) {
    throw Errors.notFound("User not found.", "USER_NOT_FOUND");
  }

  const limits: Record<string, number | null> = {
    free: 10,
    pro: 200,
    business: null,
  };

  const documentsLimit = limits[plan] ?? 10;

  return c.json(
    {
      success: true,
      data: {
        plan,
        documents_limit: documentsLimit,
        features: {
          csv_export: plan !== "free",
          api_access: plan === "business",
          priority_ocr: plan !== "free",
        },
      },
    },
    200
  );
});

/**
 * DELETE /api/user/account
 * Soft-deletes the authenticated user's account (GDPR compliance).
 * Marks all user documents as deleted and invalidates KV session.
 */
userRouter.delete("/account", async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;
  const kv = c.env.KV;

  if (!userId) {
    throw Errors.unauthorized("User session not active");
  }

  const user = await getUserById(db, userId);
  if (!user) {
    throw Errors.notFound("User not found.", "USER_NOT_FOUND");
  }

  await db
    .prepare(
      "UPDATE documents SET status = 'deleted', deleted_at = datetime('now'), updated_at = datetime('now') WHERE user_id = ? AND deleted_at IS NULL"
    )
    .bind(userId)
    .run();

  await db
    .prepare("UPDATE users SET email = ?, name = 'Deleted User', updated_at = datetime('now') WHERE id = ?")
    .bind(`deleted_${userId}@doculens.invalid`, userId)
    .run();

  await kv.delete(`session:${userId}`);

  return c.json({ success: true, data: { message: "Account deleted" } }, 200);
});

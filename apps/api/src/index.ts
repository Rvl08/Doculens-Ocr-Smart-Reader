import { Hono } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { Env, Variables } from "./types";
import { authRouter } from "./routes/auth";
import { userRouter } from "./routes/user";
import { documentsRouter } from "./routes/documents";
import { extractionsRouter } from "./routes/extractions";
import { exportRouter } from "./routes/export";
import { AppError } from "./errors";
import { corsMiddleware } from "./middleware/cors";
import { ocrQueueConsumer } from "./queue/ocrConsumer";

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

app.use("*", corsMiddleware());

app.get("/", (c) => {
  return c.json({ success: true, data: { status: "ok", service: "doculens-api" } });
});

app.route("/api/auth", authRouter);
app.route("/api/user", userRouter);
app.route("/api/documents", documentsRouter);
app.route("/api/documents", extractionsRouter);
app.route("/api/export", exportRouter);



app.onError((err, c) => {
  const isAppError = err instanceof AppError || (err && typeof err === "object" && "name" in err && err.name === "AppError");
  if (isAppError) {
    const appErr = err as AppError;
    return c.json(
      {
        success: false,
        error: {
          code: appErr.code,
          message: appErr.message,
        },
      },
      appErr.statusCode as ContentfulStatusCode
    );
  }

  // Log unexpected errors for operational visibility
  console.error("Unhandled exception occurred inside worker:", err);

  return c.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected internal server error occurred.",
      },
    },
    500
  );
});

// Custom 404 Handler
app.notFound((c) => {
  return c.json(
    {
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Route ${c.req.method} ${c.req.path} not found`,
      },
    },
    404
  );
});

export default {
  fetch: app.fetch.bind(app),
  queue: ocrQueueConsumer,
};



/**
 * Custom application error class to handle structured API error responses.
 */
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode = 400
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Factory helper for standard application errors.
 */
export class Errors {
  static badRequest(message: string, code = "BAD_REQUEST"): AppError {
    return new AppError(code, message, 400);
  }

  static unauthorized(message = "Unauthorized access", code = "UNAUTHORIZED"): AppError {
    return new AppError(code, message, 401);
  }

  static forbidden(message = "Access forbidden", code = "FORBIDDEN"): AppError {
    return new AppError(code, message, 403);
  }

  static notFound(message = "Resource not found", code = "NOT_FOUND"): AppError {
    return new AppError(code, message, 404);
  }

  static conflict(message: string, code = "CONFLICT"): AppError {
    return new AppError(code, message, 409);
  }

  static limitExceeded(message = "Limit exceeded", code = "LIMIT_EXCEEDED"): AppError {
    return new AppError(code, message, 429);
  }

  static internal(message = "Internal server error", code = "INTERNAL_ERROR"): AppError {
    return new AppError(code, message, 500);
  }
}

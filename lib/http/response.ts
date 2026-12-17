import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, RateLimitError } from "./errors";

/**
 * Standardized API JSON response helpers.
 * Exposes consistent `error` and `message` keys for uniform client error handling.
 */

export function ok<T>(data: T, status = 200, headers?: HeadersInit): NextResponse {
  return NextResponse.json(data, { status, headers });
}

export function created<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function handleApiError(error: unknown, context?: string): NextResponse {
  if (error instanceof RateLimitError) {
    return NextResponse.json(
      { error: error.message, message: error.message, code: error.code },
      {
        status: error.statusCode,
        headers: { "Retry-After": String(error.retryAfterSeconds) },
      }
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: error.message,
        message: error.message,
        code: error.code,
        ...(error.details ? { details: error.details } : {}),
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0]?.message || "Datos de entrada inválidos";
    return NextResponse.json(
      {
        error: firstIssue,
        message: firstIssue,
        code: "VALIDATION_ERROR",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  console.error(`[API Error]${context ? ` (${context})` : ""}:`, error);

  return NextResponse.json(
    {
      error: "Error interno del servidor",
      message: "Error interno del servidor",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}

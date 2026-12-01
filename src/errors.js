/**
 * Custom domain error types for predictable error handling and HTTP status mapping.
 */
export class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = "ValidationError";
    this.statusCode = 400;
    this.field = field;
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = "NotFoundError";
    this.statusCode = 404;
  }
}

export class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConflictError";
    this.statusCode = 409;
  }
}

export class PaymentError extends Error {
  constructor(message, retryable = false) {
    super(message);
    this.name = "PaymentError";
    this.statusCode = 502;
    this.retryable = retryable;
  }
}

export class PayloadTooLargeError extends Error {
  constructor(message = "Request payload exceeds maximum allowed size") {
    super(message);
    this.name = "PayloadTooLargeError";
    this.statusCode = 413;
  }
}

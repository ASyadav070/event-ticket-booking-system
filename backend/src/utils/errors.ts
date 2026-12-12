export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INSUFFICIENT_SEATS'
  | 'TICKET_LIMIT_EXCEEDED'
  | 'EVENT_NOT_FOUND'
  | 'EVENT_ALREADY_STARTED'
  | 'DUPLICATE_EVENT_CODE'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'BOOKING_NOT_FOUND'
  | 'BOOKING_ALREADY_CANCELLED'
  | 'EVENT_HAS_BOOKINGS'
  | 'INTERNAL_SERVER_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(code: 'EVENT_NOT_FOUND' | 'BOOKING_NOT_FOUND', message: string) {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(
    code: 'DUPLICATE_EVENT_CODE' | 'EVENT_HAS_BOOKINGS' | 'VALIDATION_ERROR',
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(409, code, message, details);
  }
}

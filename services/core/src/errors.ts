export class HttpError extends Error {
    readonly status: number;
    readonly code: string
    readonly details?: unknown;

    constructor(status: number, code: string, message: string, details?: unknown) {
        super(message);
        this.name = 'HttpError';
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export class NotFoundError extends HttpError {

    constructor(resource: string) {
        const message = `${resource} not found`;
        super(404, "NOT_FOUND", message);
        this.name = 'NotFoundError';
    }
}

export class ValidationError extends HttpError {

    constructor(details: {
                    field: string,
                    message: string,
                }[]
    ) {
        super(400, 'VALIDATION_ERROR', 'Request validation field', details);
        this.name = 'ValidationError';
    }
}

export class ConflictError extends HttpError {
    constructor(code: string, message: string) {
        super(409, code, message);
        this.name = 'ConflictError';
    }
}

export class IdempotencyKeyReusedError extends HttpError {
    constructor() {
        super(422, "IDEMPOTENCY_KEY_REUSED", 'Idempotency-Key was already used with a different request body');
    }
}

export class PayloadTooLargeError extends HttpError {
    constructor(maxBytes: number) {
        super(413, 'FILE_TOO_LARGE', `File is larger than ${maxBytes} bytes`);
        this.name = 'PayloadTooLargeError';
    }
}

export class UnsupportedMediaTypeError extends HttpError {
    constructor(message: string) {
        super(415, 'UNSUPPORTED_FILE_TYPE', message);
        this.name = 'UnsupportedMediaTypeError';
    }
}

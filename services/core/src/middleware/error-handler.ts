import {HttpError, NotFoundError} from "../errors.ts";
import type {NextFunction, Response, Request} from "express";
import {logger} from "../logger.ts";

export function notFoundHandler(req: Request, res: Response, next: NextFunction) {
    next(new NotFoundError(`Route ${req.method} ${req.path}`));
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
    if (res.headersSent) {
        return next(err)
    }

    if (err instanceof HttpError) {
        return res.status(err.status).send({
            error: {
                code: err.code,
                message: err.message,
                details: err.details,
            }
        })
    }

    if (typeof err === 'object' && err !== null && 'type' in err && err.type === 'entity.parse.failed') {
        return res.status(400).send({
            error: {
                code: "INVALID_JSON",
                message: 'Request body is not valid JSON'
            }
        })
    }
    res.err = err instanceof Error ? err : new Error(String(err));
    return res.status(500).send({
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: 'Something went wrong'
        }
    })
}
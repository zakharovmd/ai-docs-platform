import type {NextFunction, Request, Response} from 'express';
import multer from 'multer';
import {PayloadTooLargeError, ValidationError} from '../errors.ts';

// Accepts one multipart file in the `file` field, kept in memory (the size is capped),
// and turns multer errors into the app's HttpErrors.
export function createFileUpload(maxBytes: number) {
    const upload = multer({
        storage: multer.memoryStorage(),
        limits: {fileSize: maxBytes, files: 1},
        // Browsers and curl send the file name as raw UTF-8; the default latin1 garbles Cyrillic.
        defParamCharset: 'utf8',
    }).single('file');

    // Generic over route params, so a handler after it still sees typed req.params.
    return <P>(req: Request<P>, res: Response, next: NextFunction) => {
        upload(req as unknown as Request, res, (err: unknown) => {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return next(new PayloadTooLargeError(maxBytes));
                }
                return next(new ValidationError([{field: err.field ?? 'file', message: err.message}]));
            }
            next(err);
        });
    };
}

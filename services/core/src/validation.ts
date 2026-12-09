import type { z } from 'zod';
import { ValidationError } from './errors.ts';

export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
    const result = schema.safeParse(body);
    if (!result.success) {
        throw new ValidationError(
            result.error.issues.map((issue) => ({
                field: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
                message: issue.message,
            })),
        );
    }
    return result.data;
}
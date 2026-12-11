import { z } from 'zod';
import { ValidationError } from '../errors.ts';

// Position of a document in the list: the sort keys of the last document on the page.
export type Cursor = { createdAt: string; id: string };

const cursorSchema = z.object({ createdAt: z.string(), id: z.string() });

// Sort order of the list: by creation time, then by id (two documents can share a millisecond).
// ISO dates compare correctly as strings.
export function compareByCreation(a: Cursor, b: Cursor): number {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    if (a.id !== b.id) return a.id < b.id ? -1 : 1;
    return 0;
}

// The client must not depend on what is inside the cursor, so it is an opaque base64url string.
export function encodeCursor(doc: Cursor): string {
    return Buffer.from(JSON.stringify({ createdAt: doc.createdAt, id: doc.id })).toString('base64url');
}

export function decodeCursor(cursor: string): Cursor {
    try {
        return cursorSchema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
    } catch {
        throw new ValidationError([{ field: 'cursor', message: 'is invalid' }]);
    }
}
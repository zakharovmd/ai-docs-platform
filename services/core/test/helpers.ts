import {createApp} from '../src/app.ts';
import {createInMemoryDocumentsRepository} from '../src/documents/documents.repository.ts';
import {createDocumentsService} from '../src/documents/documents.service.ts';
import {createInMemoryIdempotencyStore} from "../src/idempotency/idempotency.store.ts";

export const ALLOWED_ORIGINS = ['http://allowed.test']
const idempotencyStore = createInMemoryIdempotencyStore()

export function createTestApp() {
    return createApp({
        documentsService: createDocumentsService(createInMemoryDocumentsRepository()),
        corsOrigins: ALLOWED_ORIGINS,
        idempotencyStore,
    });
}
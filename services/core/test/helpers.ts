import { createApp } from '../src/app.ts';
import { createInMemoryDocumentsRepository } from '../src/documents/documents.repository.ts';
import { createDocumentsService } from '../src/documents/documents.service.ts';

export function createTestApp() {
    return createApp({
        documentsService: createDocumentsService(createInMemoryDocumentsRepository()),
    });
}
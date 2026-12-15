import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../src/app.ts';
import {createInMemoryDocumentsRepository} from '../src/documents/documents.repository.ts';
import {createDocumentsService} from '../src/documents/documents.service.ts';
import {createInMemoryIdempotencyStore} from "../src/idempotency/idempotency.store.ts";
import {createDiskDocumentFilesRepository} from "../src/documents/document-files.repository.ts";

export const ALLOWED_ORIGINS = ['http://allowed.test']
const idempotencyStore = createInMemoryIdempotencyStore()

// Tests that upload files pass their own temporary filesDir. The default is only for tests that
// never upload: the directory is created on the first upload, so it stays absent.
const UNUSED_FILES_DIR = join(tmpdir(), 'ai-docs-core-test-unused');

export function createTestApp(options: { filesDir?: string; maxFileSizeBytes?: number } = {}) {
    const filesRepository = createDiskDocumentFilesRepository(options.filesDir ?? UNUSED_FILES_DIR);
    return createApp({
        documentsService: createDocumentsService(createInMemoryDocumentsRepository(), filesRepository),
        corsOrigins: ALLOWED_ORIGINS,
        idempotencyStore,
        maxFileSizeBytes: options.maxFileSizeBytes ?? 10 * 1024 * 1024,
    });
}

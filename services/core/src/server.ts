import type {AddressInfo} from "node:net";
import {createApp} from "./app.ts";
import {createDocumentsService} from "./documents/documents.service.ts";
import {createInMemoryDocumentsRepository} from "./documents/documents.repository.ts";
import {logger} from "./logger.ts";
import {config} from "./config.ts";
import {createInMemoryIdempotencyStore} from "./idempotency/idempotency.store.ts";
import {createDiskDocumentFilesRepository} from "./documents/document-files.repository.ts";

const documentsRepository = createInMemoryDocumentsRepository();
const documentFilesRepository = createDiskDocumentFilesRepository(config.FILES_DIR);
const documentsService = createDocumentsService(documentsRepository, documentFilesRepository);
const idempotencyStore = createInMemoryIdempotencyStore()
const app = createApp({
    documentsService,
    corsOrigins: config.CORS_ORIGINS,
    idempotencyStore,
    maxFileSizeBytes: config.MAX_FILE_SIZE_BYTES,
});

process.on('uncaughtException', (err) => {
    logger.fatal({err}, 'Uncaught exception');
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    logger.fatal({err: reason}, 'Unhandled promise rejection');
    process.exit(1);
});

const server = app.listen(config.PORT, config.HOST, (error) => {
    if (error) {
        logger.fatal({err: error}, 'Fatal error');
        process.exit(1);
    }
    const {address, port} = server.address() as AddressInfo;
    const urlHost = address.includes(':') ? `[${address}]` : address;
    logger.info({host: address, port}, `Listening on http://${urlHost}:${port}`);
});

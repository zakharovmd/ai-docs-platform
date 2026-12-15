import express from "express";
import type {DocumentsService} from "./documents/documents.service.ts";
import {requestLogger} from "./middleware/request-logger.ts";
import {errorHandler, notFoundHandler} from "./middleware/error-handler.ts";
import {createDocumentsRouter} from "./documents/documents.router.ts";
import {addCacheControlMiddleware} from "./middleware/cache-control-middleware.ts";
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import {openApiDocument} from "./openapi.ts";
import type {IdempotencyStore} from "./idempotency/idempotency.store.ts";

export type AppDependencies = {
    documentsService: DocumentsService;
    corsOrigins: string[];
    idempotencyStore: IdempotencyStore;
    maxFileSizeBytes: number;
};

export function createApp(deps: AppDependencies) {
    const app = express();
    app.disable("x-powered-by");
    const documentsRouter = createDocumentsRouter(deps.documentsService, deps.idempotencyStore, deps.maxFileSizeBytes);
    app.use(requestLogger);
    app.use(cors({origin: deps.corsOrigins, exposedHeaders: ['X-Request-Id', 'ETag', 'Content-Disposition']}));

    app.use(express.json());

    app.use('/v1/documents', addCacheControlMiddleware, documentsRouter);


    app.get('/health', (req, res) => {
        res.status(200).send({message: 'ok'})
    })

    app.get('/openapi.json', (req, res) => {
        res.json(openApiDocument);
    });
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

    app.use(notFoundHandler);

    app.use(errorHandler);

    return app;
}
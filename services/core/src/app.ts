import express from "express";
import type {DocumentsService} from "./documents/documents.service.ts";
import {requestLogger} from "./middleware/request-logger.ts";
import {errorHandler, notFoundHandler} from "./middleware/error-handler.ts";
import {createDocumentsRouter} from "./documents/documents.router.ts";

export type AppDependencies = {
    documentsService: DocumentsService;
};

export function createApp(deps: AppDependencies) {
    const app = express();
    app.disable("x-powered-by");
    const documentsRouter = createDocumentsRouter(deps.documentsService);
    app.use(requestLogger);

    app.use(express.json());

    app.use('/documents', documentsRouter);


    app.get('/health', (req, res) => {
        res.status(200).send({message: 'ok'})
    })

    app.use(notFoundHandler);

    app.use(errorHandler);

    return app;
}
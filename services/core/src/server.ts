import express from 'express';
import {documentsRouter} from "./documents/documents.router.ts";
import {errorHandler, notFoundHandler} from "./middleware/error-handler.ts";
import {logger} from "./logger.ts";
import {requestLogger} from "./middleware/request-logger.ts";

const app = express();
app.use(requestLogger);

app.use(express.json());

app.use('/documents', documentsRouter);

const PORT = process.env.PORT || 3000;

app.get('/health', (req, res) => {
    res.status(200).send({message: 'ok'})
})

app.use(notFoundHandler);

app.use(errorHandler);

process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    logger.fatal({ err: reason }, 'Unhandled promise rejection');
    process.exit(1);
});

app.listen(PORT, () => {
    logger.info(`Listening on port ${PORT}`);
})
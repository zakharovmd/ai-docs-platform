import {Router} from 'express';
import {parseBody} from "../validation.ts";
import {createDocSchema, listDocsQuerySchema, updateDocSchema} from "./documents.schemas.ts";
import type {DocumentsService} from "./documents.service.ts";
import type {IdempotencyStore} from "../idempotency/idempotency.store.ts";
import {IdempotencyKeyReusedError, ValidationError} from "../errors.ts";
import {createFileUpload} from "../middleware/file-upload.ts";


export function createDocumentsRouter(
    service: DocumentsService,
    idempotencyStore: IdempotencyStore,
    maxFileSizeBytes: number,
): Router {
    const router = Router();
    const fileUpload = createFileUpload(maxFileSizeBytes);

    router.get('/', (req, res) => {
        const payload = parseBody(listDocsQuerySchema, req.query)
        return res.json(service.list(payload))
    })

    router.get('/:id', (req, res) => {
        return res.json(service.get(req.params.id))
    })

    router.post('/', (req, res) => {
        const idempotencyKey = req.get('Idempotency-Key');
        const fingerprint = JSON.stringify(req.body);
        if (idempotencyKey !== undefined) {
            const stored = idempotencyStore.get(idempotencyKey);
            if (stored) {
                if (stored.fingerprint !== fingerprint) {
                    throw new IdempotencyKeyReusedError();
                }
                res.set('Idempotent-Replayed', 'true');
                res.location(stored.location).status(stored.status).json(stored.body);
                return;
            }
        }

        const input = parseBody(createDocSchema, req.body);
        const doc = service.create(input);
        const location = `${req.baseUrl}/${doc.id}`;
        if (idempotencyKey !== undefined) {
            idempotencyStore.save(idempotencyKey, {fingerprint, status: 201, location, body: doc});
        }
        req.log.info({documentId: doc.id}, 'Document created');
        res.location(location).status(201).json(doc);
    });

    router.patch('/:id', (req, res) => {
        const body: unknown = req.body;
        const changedInput = parseBody(updateDocSchema, body);
        return res.status(200).send(service.update(req.params.id, changedInput));
    })

    router.post('/:id/archive', (req, res) => {
        return res.status(200).json(service.archive(req.params.id))
    })

    router.put('/:id/file', fileUpload, async (req, res) => {
        if (!req.file) {
            throw new ValidationError([{field: 'file', message: 'is required'}]);
        }
        const file = await service.attachFile(req.params.id, {name: req.file.originalname, data: req.file.buffer});
        req.log.info({documentId: req.params.id, size: file.size}, 'File attached');
        res.status(200).json(file);
    })

    router.get('/:id/file', async (req, res) => {
        const file = await service.getFile(req.params.id);
        res.attachment(file.name);
        res.set({'Content-Type': file.contentType, 'X-Content-Type-Options': 'nosniff'});
        res.status(200).send(file.data);
    })

    router.delete('/:id', async (req, res) => {
        await service.remove(req.params.id)
        res.status(204).end()
    })


    return router;
}




import {Router} from 'express';
import {parseBody} from "../validation.ts";
import {createDocSchema, listDocsQuerySchema, updateDocSchema} from "./documents.schemas.ts";
import type {DocumentsService} from "./documents.service.ts";
import type {IdempotencyStore} from "../idempotency/idempotency.store.ts";
import {IdempotencyKeyReusedError} from "../errors.ts";


export function createDocumentsRouter(service: DocumentsService, idempotencyStore: IdempotencyStore): Router {
    const router = Router();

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

    router.delete('/:id', (req, res) => {
        service.remove(req.params.id)
        return res.status(204).end()
    })


    return router;
}




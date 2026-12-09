import {Router} from 'express';
import {parseBody} from "../validation.ts";
import {createDocSchema, updateDocSchema} from "./documents.schemas.ts";
import type {DocumentsService} from "./documents.service.ts";


export function createDocumentsRouter(service: DocumentsService): Router {
    const router = Router();

    router.get('/', (req, res) => {
        let search: string | undefined = undefined;
        if (typeof req.query.search === "string") {
            search = req.query.search
        }
        return res.json(service.list(search))
    })

    router.get('/:id', (req, res) => {
        return res.json(service.get(req.params.id))
    })

    router.post('/', (req, res) => {
        const input = parseBody(createDocSchema, req.body);
        const doc = service.create(input);
        req.log.info({documentId: doc.id}, 'Document created');
        res.status(201).json(doc);
    });

    router.patch('/:id', (req, res) => {
        const body: unknown = req.body;
        const changedInput = parseBody(updateDocSchema, body);
        return res.status(200).send(service.update(req.params.id, changedInput));
    })

    router.delete('/:id', (req, res) => {
        service.remove(req.params.id)
        return res.status(204).end()
    })


    return router;
}




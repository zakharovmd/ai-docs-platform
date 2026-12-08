import {Router} from 'express';
import {createDoc, deleteDoc, type Doc, getDoc, listDocs, updateDoc} from "./documents.store.ts";

export const documentsRouter = Router();

documentsRouter.get('/', (req, res) => {

    return res.json(listDocs())
})

documentsRouter.get('/:id', (req, res) => {
    return res.json(getDoc(req.params.id))
})

documentsRouter.post('/', (req, res) => {
    const body: unknown = req.body;

    if (typeof body !== 'object' || body === null) {
        res.status(400).send({message: 'Body must be a JSON object'});
        return;
    }
    const {title, content} = body as Record<string, unknown>;
    if (!title || typeof title !== "string" || title.trim().length === 0) {
        res.status(400).send({message: 'title must be a non-empty string'});
        return;
    }

    if (typeof content !== "string") {
        res.status(400).send({message: 'Invalid content'});
        return;
    }


    return res.status(201).json(createDoc(title, content ?? ''));
})

documentsRouter.patch('/:id', (req, res) => {
    const body: unknown = req.body;

    if (typeof body !== 'object' || body === null) {
        res.status(400).send({message: 'Body must be a JSON object'});
        return;
    }
    const {title, content} = body as Record<string, unknown>;
    if (typeof title !== "string") {
        res.status(400).send({message: 'title must be a string'});
        return;
    }

    if (typeof content !== "string") {
        res.status(400).send({message: 'Invalid content'});
        return;
    }

    const editedDoc = updateDoc(req.params.id, body)

    if (!editedDoc) {
        res.status(404).send({message: 'Not Found'});
    }

    return res.status(200).send(editedDoc);
})

documentsRouter.delete('/:id', (req, res) => {
    const isDocumentDeleted = deleteDoc(req.params.id)
    if (!isDocumentDeleted) {
        res.status(404).send({message: 'Not Found'});
    }
    return res.status(204)
})


import {Router} from 'express';
import {createDoc, deleteDoc, getDoc, listDocs, updateDoc} from "./documents.store.ts";
import {NotFoundError} from "../errors.ts";
import {parseBody} from "../validation.ts";
import {createDocSchema, updateDocSchema} from "./documents.shemas.ts";

export const documentsRouter = Router();

documentsRouter.get('/', (req, res) => {
    const search = req.query.search?.toString();
    return res.json(listDocs(search))
})

documentsRouter.get('/:id', (req, res) => {
    const currentDoc = getDoc(req.params.id)

    if (!currentDoc) {
        throw new NotFoundError('Document');
    }
    return res.json(currentDoc)
})

documentsRouter.post('/', (req, res) => {
    const body: unknown = req.body;

    const {title, content} = parseBody(createDocSchema, body)
    const createdDoc = createDoc(title, content)
    req.log.info({documentId: createdDoc.id}, 'Document created')

    return res.status(201).json(createdDoc)

})

documentsRouter.patch('/:id', (req, res) => {
    const body: unknown = req.body;

    const {title, content} = parseBody(updateDocSchema, body)

    const editedDoc = updateDoc(req.params.id, {title, content})

    if (!editedDoc) {
        throw new NotFoundError("Document")
    }

    return res.status(200).send(editedDoc);
})

documentsRouter.delete('/:id', (req, res) => {
    const isDocumentDeleted = deleteDoc(req.params.id)
    if (!isDocumentDeleted) {
        throw new NotFoundError("Document")
    }
    return res.status(204).send(isDocumentDeleted)
})


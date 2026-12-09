import type {Doc, DocumentsRepository} from "./documents.repository.ts";
import type {CreateDocInput, UpdateDocInput} from "./documents.schemas.ts";
import {NotFoundError} from "../errors.ts";
import {randomUUID} from "node:crypto";

export function createDocumentsService(repository: DocumentsRepository) {
    const get = (id: string): Doc => {
        const currentDocument = repository.findById(id);
        if (!currentDocument) {
            throw new NotFoundError('Document');
        }
        return currentDocument
    }

    return {
        list(search?: string): Doc[] {
            return repository.findAll(search)
        },
        get: get,
        create(input: CreateDocInput): Doc {
            const generatedId = randomUUID()
            const currentDate = new Date().toISOString()
            const newDocument: Doc = {
                ...input,
                id: generatedId,
                createdAt: currentDate,
                updatedAt: currentDate
            }
            repository.save(newDocument)
            return newDocument
        },
        update(id: string, changes: UpdateDocInput): Doc {
            const currentDocument = get(id)
            const currentDate = new Date().toISOString()

            const changedDocument = {
                ...currentDocument,
                ...changes,
                updatedAt: currentDate
            }

            repository.save(changedDocument)
            return changedDocument
        },
        remove(id: string): void {
            const isDeletedSuccess = repository.delete(id);
            if (!isDeletedSuccess) {
                throw new NotFoundError('Document');
            }
        },
    };
}

export type DocumentsService = ReturnType<typeof createDocumentsService>;
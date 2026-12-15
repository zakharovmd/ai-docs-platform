import type {Doc, DocumentsRepository} from "./documents.repository.ts";
import type {CreateDocInput, ListDocsQuery, UpdateDocInput} from "./documents.schemas.ts";
import {ConflictError, NotFoundError} from "../errors.ts";
import {randomUUID} from "node:crypto";
import {type Cursor, decodeCursor, encodeCursor} from "./cursor.ts";

export function createDocumentsService(repository: DocumentsRepository) {
    const get = (id: string): Doc => {
        const currentDocument = repository.findById(id);
        if (!currentDocument) {
            throw new NotFoundError('Document');
        }
        return currentDocument
    }

    return {
        list(query: ListDocsQuery): {
            data: Doc[],
            nextCursor: string | null
        } {
            let decodedAfter: Cursor | undefined = undefined
            if (query.cursor) {
                decodedAfter = decodeCursor(query.cursor);
            }
            const items = repository.findAll({
                search: query.search,
                limit: query.limit + 1,
                after: decodedAfter,
                archived: query.archived,
            })
            const data = items.slice(0, query.limit)
            const last = data.at(-1)
            const nextCursor = items.length > query.limit && last ? encodeCursor(last) : null
            return {data, nextCursor}
        },
        get: get,
        create(input: CreateDocInput): Doc {
            const generatedId = randomUUID()
            const currentDate = new Date().toISOString()
            const newDocument: Doc = {
                ...input,
                id: generatedId,
                createdAt: currentDate,
                updatedAt: currentDate,
                archivedAt: null,
            }
            repository.save(newDocument)
            return newDocument
        },
        // Idempotent: archiving again returns the document with its first archivedAt.
        archive(id: string): Doc {
            const currentDocument = get(id)
            if (currentDocument.archivedAt !== null) {
                return currentDocument
            }
            const currentDate = new Date().toISOString()
            const archivedDocument: Doc = {
                ...currentDocument,
                archivedAt: currentDate,
                updatedAt: currentDate,
            }
            repository.save(archivedDocument)
            return archivedDocument
        },
        update(id: string, changes: UpdateDocInput): Doc {
            const currentDocument = get(id)
            if (currentDocument.archivedAt !== null) {
                throw new ConflictError('DOCUMENT_ARCHIVED', 'Archived document cannot be modified')
            }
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
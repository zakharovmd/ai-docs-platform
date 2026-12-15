import {compareByCreation, type Cursor} from "./cursor.ts";

export type Doc = {
    id: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    // ISO date of archiving; null for documents that are not archived.
    archivedAt: string | null;
};


export interface DocumentsRepository {
    // Returns only archived documents when `archived` is true, only non-archived ones otherwise.
    findAll(options: { search?: string; limit: number; after?: Cursor; archived: boolean }): Doc[];

    findById(id: string): Doc | undefined;

    save(doc: Doc): void;

    delete(id: string): boolean;
}

export function createInMemoryDocumentsRepository(): DocumentsRepository {
    const docs = new Map<string, Doc>();

    return {
        findAll(options) {
            // Filter by archive state before the limit, so a page is never cut short by hidden documents.
            let items = [...docs.values()]
                .filter(it => options.archived ? it.archivedAt !== null : it.archivedAt === null)
                .sort(compareByCreation);
            if (options.after) {
                const cursorPoint = options.after;
                items = items.filter(it => compareByCreation(it, cursorPoint) > 0)
            }
            if (options.search !== undefined && typeof options.search === 'string') {
                const search = options.search;
                return items.filter(x => x.title.toLocaleLowerCase().includes(search.toLowerCase())).slice(0, options.limit);
            }
            return items.slice(0, options.limit);
        },
        findById(id) {
            return docs.get(id)
        },
        save(doc) {
            docs.set(doc.id, {
                ...doc
            })
        },
        delete(id) {
            return docs.delete(id)
        },
    };
}

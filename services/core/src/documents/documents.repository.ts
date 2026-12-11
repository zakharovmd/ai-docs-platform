import {compareByCreation, type Cursor} from "./cursor.ts";

export type Doc = {
    id: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
};


export interface DocumentsRepository {
    findAll(options: { search?: string; limit: number; after?: Cursor }): Doc[];

    findById(id: string): Doc | undefined;

    save(doc: Doc): void;

    delete(id: string): boolean;
}

export function createInMemoryDocumentsRepository(): DocumentsRepository {
    const docs = new Map<string, Doc>();

    return {
        findAll(options) {
            let items = [...docs.values()].sort(compareByCreation);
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

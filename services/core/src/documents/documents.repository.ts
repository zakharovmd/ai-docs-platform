
export type Doc = {
    id: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
};


export interface DocumentsRepository {
    findAll(search?: string): Doc[];

    findById(id: string): Doc | undefined;

    save(doc: Doc): void;

    delete(id: string): boolean;
}

export function createInMemoryDocumentsRepository(): DocumentsRepository {
    const docs = new Map<string, Doc>();

    return {
        findAll(search) {
            if (search && typeof search === 'string') {
                return [...docs.values()].filter(x => x.title.toLocaleLowerCase().includes(search.toLowerCase()));
            }
            return [...docs.values()]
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

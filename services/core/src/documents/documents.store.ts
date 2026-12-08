import {randomUUID} from 'node:crypto';

export type Doc = {
    id: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
};

const docs = new Map<string, Doc>();

export const listDocs = (search?: string | undefined): Doc[] => {
    if (search && typeof search === 'string') {
        return [...docs.values()].filter(x => x.title.toLocaleLowerCase().includes(search))
    }
    return [...docs.values()]
}

export const getDoc = (id: string): Doc | undefined => {
    return docs.get(id)
}

export const createDoc = (title: string, content: string): Doc => {
    const newDoc: Doc = {
        id: randomUUID(),
        title,
        content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    }

    docs.set(newDoc.id, newDoc)

    return newDoc
}

export const updateDoc = (id: string, changes: Partial<Pick<Doc, "title" | "content">>): Doc | undefined => {
    const currentDoc = docs.get(id)
    if (!currentDoc) {
        return undefined
    }
    docs.set(id, {
        ...currentDoc,
        ...changes,
    })

    return {
        ...currentDoc,
        ...changes,
    }
}

export const deleteDoc = (id: string): boolean => {
    return docs.delete(id)
}
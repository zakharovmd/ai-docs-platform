import {randomUUID} from 'node:crypto';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export type DocumentFileMeta = {
    // Name of the file on disk; never the user's file name.
    id: string;
    // Original file name, returned on download.
    name: string;
    contentType: string;
    size: number;
    uploadedAt: string;
};

export type NewDocumentFile = { name: string; contentType: string; data: Buffer };

// One file per document, keyed by document id.
export interface DocumentFilesRepository {
    find(documentId: string): DocumentFileMeta | undefined;

    read(documentId: string): Promise<Buffer | undefined>;

    // Replaces the document's previous file, if any.
    save(documentId: string, file: NewDocumentFile): Promise<DocumentFileMeta>;

    delete(documentId: string): Promise<void>;
}

// Metadata in memory (like documents), bytes on disk as <dir>/<file id>.
export function createDiskDocumentFilesRepository(dir: string): DocumentFilesRepository {
    const files = new Map<string, DocumentFileMeta>();
    const pathOf = (meta: DocumentFileMeta) => join(dir, meta.id);

    return {
        find(documentId) {
            return files.get(documentId);
        },
        async read(documentId) {
            const meta = files.get(documentId);
            return meta ? readFile(pathOf(meta)) : undefined;
        },
        async save(documentId, file) {
            const meta: DocumentFileMeta = {
                id: randomUUID(),
                name: file.name,
                contentType: file.contentType,
                size: file.data.length,
                uploadedAt: new Date().toISOString(),
            };
            await mkdir(dir, {recursive: true});
            await writeFile(pathOf(meta), file.data);
            const previous = files.get(documentId);
            files.set(documentId, meta);
            if (previous) {
                await rm(pathOf(previous), {force: true});
            }
            return meta;
        },
        async delete(documentId) {
            const meta = files.get(documentId);
            if (!meta) return;
            files.delete(documentId);
            await rm(pathOf(meta), {force: true});
        },
    };
}

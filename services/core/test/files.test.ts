import {mkdtemp, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {createTestApp} from './helpers.ts';

let filesDir: string;
let app: ReturnType<typeof createTestApp>;

const PDF = Buffer.from('%PDF-1.4\n%fake but signed\n');

beforeEach(async () => {
    filesDir = await mkdtemp(join(tmpdir(), 'ai-docs-core-files-'));
    app = createTestApp({filesDir});
});

afterEach(async () => {
    await rm(filesDir, {recursive: true, force: true});
});

async function createDocument() {
    const res = await request(app).post('/v1/documents').send({title: 'With file'});
    expect(res.status).toBe(201);
    return res.body.id as string;
}

function upload(id: string, data: Buffer, filename: string) {
    return request(app).put(`/v1/documents/${id}/file`).attach('file', data, filename);
}

// Downloads keep the raw bytes instead of letting supertest parse text or JSON.
function download(id: string) {
    return request(app).get(`/v1/documents/${id}/file`)
        .buffer(true)
        .parse((res, callback) => {
            const chunks: Buffer[] = [];
            res.on('data', (chunk: Buffer) => chunks.push(chunk));
            res.on('end', () => callback(null, Buffer.concat(chunks)));
        });
}

const filesOnDisk = () => readdir(filesDir);

describe('PUT /v1/documents/:id/file', () => {
    it('stores a file and downloads it under its original Cyrillic name', async () => {
        const id = await createDocument();
        const content = Buffer.from('# Отчёт\n\nТекст.\n');

        const res = await upload(id, content, 'Отчёт.md');

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            name: 'Отчёт.md',
            size: content.length,
            contentType: 'text/markdown; charset=utf-8',
            uploadedAt: expect.any(String),
        });
        expect(res.body).not.toHaveProperty('id');
        expect(await filesOnDisk()).toHaveLength(1);

        const file = await download(id);
        expect(file.status).toBe(200);
        expect(file.headers['content-type']).toBe('text/markdown; charset=utf-8');
        expect(file.headers['content-disposition'])
            .toContain("filename*=UTF-8''%D0%9E%D1%82%D1%87%D1%91%D1%82.md");
        expect(file.headers['x-content-type-options']).toBe('nosniff');
        expect(file.body).toEqual(content);
    });

    it('accepts a PDF with a PDF signature', async () => {
        const id = await createDocument();

        const res = await upload(id, PDF, 'scan.PDF');

        expect(res.status).toBe(200);
        expect(res.body.contentType).toBe('application/pdf');
        expect((await download(id)).body).toEqual(PDF);
    });

    it('replaces the previous file and removes it from disk', async () => {
        const id = await createDocument();
        await upload(id, Buffer.from('first'), 'first.txt');

        const res = await upload(id, PDF, 'second.pdf');

        expect(res.status).toBe(200);
        expect(await filesOnDisk()).toHaveLength(1);
        const file = await download(id);
        expect(file.headers['content-disposition']).toContain('second.pdf');
        expect(file.body).toEqual(PDF);
    });

    it.each([
        ['text renamed to .pdf', Buffer.from('just text'), 'fake.pdf'],
        ['PDF renamed to .txt', PDF, 'fake.txt'],
        ['binary renamed to .md', Buffer.from([0x4d, 0x5a, 0x00, 0x90, 0x00]), 'fake.md'],
        ['invalid UTF-8 as .txt', Buffer.from([0xff, 0xfe, 0xfd]), 'fake.txt'],
        ['unsupported extension', Buffer.from('MZ'), 'tool.exe'],
    ])('rejects %s with 415 and stores nothing', async (_case, data, filename) => {
        const id = await createDocument();

        const res = await upload(id, data, filename);

        expect(res.status).toBe(415);
        expect(res.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');
        expect(await filesOnDisk()).toEqual([]);
    });

    it('rejects a file over the configured limit with 413 and stores nothing', async () => {
        app = createTestApp({filesDir, maxFileSizeBytes: 10});
        const id = await createDocument();

        const res = await upload(id, Buffer.from('more than ten bytes'), 'big.txt');

        expect(res.status).toBe(413);
        expect(res.body.error.code).toBe('FILE_TOO_LARGE');
        expect(await filesOnDisk()).toEqual([]);
    });

    it('rejects an upload to an archived document with 409 and stores nothing', async () => {
        const id = await createDocument();
        await request(app).post(`/v1/documents/${id}/archive`);

        const res = await upload(id, Buffer.from('text'), 'note.txt');

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('DOCUMENT_ARCHIVED');
        expect(await filesOnDisk()).toEqual([]);
    });

    it('rejects a request without a file with 400', async () => {
        const id = await createDocument();

        const res = await request(app).put(`/v1/documents/${id}/file`).field('other', 'value');

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe('file');
    });

    it('returns 404 for an unknown document', async () => {
        const res = await upload('unknown', Buffer.from('text'), 'note.txt');

        expect(res.status).toBe(404);
        expect(await filesOnDisk()).toEqual([]);
    });
});

describe('GET /v1/documents/:id/file', () => {
    it('returns 404 when no file is attached', async () => {
        const id = await createDocument();

        const res = await request(app).get(`/v1/documents/${id}/file`);

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 404 for an unknown document', async () => {
        const res = await request(app).get('/v1/documents/unknown/file');

        expect(res.status).toBe(404);
    });
});

describe('DELETE /v1/documents/:id', () => {
    it('removes the attached file from disk', async () => {
        const id = await createDocument();
        await upload(id, Buffer.from('text'), 'note.txt');
        expect(await filesOnDisk()).toHaveLength(1);

        const res = await request(app).delete(`/v1/documents/${id}`);

        expect(res.status).toBe(204);
        expect(await filesOnDisk()).toEqual([]);
    });
});

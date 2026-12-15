import request from 'supertest';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createTestApp} from "./helpers.ts";

let app: ReturnType<typeof createTestApp>;

async function createDocument(body: object) {
    const res = await request(app).post('/v1/documents').send(body);
    expect(res.status).toBe(201);
    return res.body;
}

beforeEach(() => {
    app = createTestApp();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('POST /v1/documents/:id/archive', () => {
    it('archives a document and moves it to the archived list', async () => {
        const doc = await createDocument({title: 'To archive'});
        expect(doc.archivedAt).toBeNull();

        const res = await request(app).post(`/v1/documents/${doc.id}/archive`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({id: doc.id, archivedAt: expect.any(String)});

        const active = await request(app).get('/v1/documents');
        expect(active.body.data.map((d: { id: string }) => d.id)).not.toContain(doc.id);

        const archived = await request(app).get('/v1/documents?archived=true');
        expect(archived.body.data.map((d: { id: string }) => d.id)).toEqual([doc.id]);
    });

    it('keeps the first archivedAt when archived again', async () => {
        vi.useFakeTimers({toFake: ['Date']});
        const doc = await createDocument({title: 'Twice'});

        vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        const first = await request(app).post(`/v1/documents/${doc.id}/archive`);

        vi.setSystemTime(new Date('2026-02-01T00:00:00.000Z'));
        const second = await request(app).post(`/v1/documents/${doc.id}/archive`);

        expect(first.body.archivedAt).toBe('2026-01-01T00:00:00.000Z');
        expect(second.status).toBe(200);
        expect(second.body.archivedAt).toBe('2026-01-01T00:00:00.000Z');
    });

    it('returns 404 for an unknown id', async () => {
        const res = await request(app).post('/v1/documents/unknown/archive');

        expect(res.status).toBe(404);
        expect(res.body.error.code).toBe('NOT_FOUND');
    });
});

describe('archived documents', () => {
    it('rejects PATCH of an archived document with 409', async () => {
        const doc = await createDocument({title: 'Frozen'});
        await request(app).post(`/v1/documents/${doc.id}/archive`);

        const res = await request(app).patch(`/v1/documents/${doc.id}`).send({title: 'Changed'});

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe('DOCUMENT_ARCHIVED');
    });

    it('rejects an invalid archived query param with 400', async () => {
        const res = await request(app).get('/v1/documents?archived=abc');

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe('archived');
    });
});

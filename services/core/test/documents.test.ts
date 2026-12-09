import request from 'supertest';
import {beforeEach, describe, expect, it} from 'vitest';
import {createApp} from '../src/app.ts';
import {createInMemoryDocumentsRepository, type Doc} from '../src/documents/documents.repository.ts';
import {createDocumentsService} from '../src/documents/documents.service.ts';

let app: ReturnType<typeof createApp>;

async function createDocument(body: object) {
    const res = await request(app).post('/documents').send(body);
    expect(res.status).toBe(201);
    return res.body;
}

beforeEach(() => {
    const repository = createInMemoryDocumentsRepository();
    app = createApp({documentsService: createDocumentsService(repository)});
});


describe('GET /documents', () => {
    it('searching without register', async () => {
        const body_1 = await createDocument({title: 'Hello World'});
        const body_2 = await createDocument({title: 'Other'});

        const getItemWithQuery = await request(app).get('/documents?search=hello');

        expect(getItemWithQuery.body.length === 1).toBe(true);
        expect(getItemWithQuery.body[0]).toMatchObject({title: 'Hello World'});
    })

    it('invalid ID', async () => {
        const res = await request(app).get('/documents/123');

        expect(res.status).toBe(404)
        expect(res.body).toEqual({error: {code: 'NOT_FOUND', message: 'Document not found'}});
    })
})

describe('POST /documents', () => {
    it('creates a document with trimmed title and default content', async () => {
        const body = await createDocument({title: '  First  '});

        expect(body).toMatchObject({title: 'First', content: ''});
        expect(body.id).toEqual(expect.any(String));
    });

    it('exclude unnecessary fields', async () => {
        const body = await createDocument({title: 'A', id: 'hacked', createdAt: 'yesterday'})

        expect(body.id).not.toBe('hacked');
        expect(body.createdAt).not.toBe('yesterday');
    })

    it('invalid JSON', async () => {
        const res = await request(app).post("/documents").set('Content-Type', 'application/json').send('{bad')

        expect(res.status).toBe(400)
        expect(res.body.error.code).toBe('INVALID_JSON');


    })

    it('returns all validation errors at once', async () => {
        const res = await request(app).post('/documents').send({title: '', content: 42});

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details).toEqual([
            {field: 'title', message: 'must be a non empty string'},
            {field: 'content', message: 'must be a string'},
        ]);
    });
})

describe('PATCH /documents/', () => {
    it('change only sended fields', async () => {
        const body = await createDocument({title: 'Old', content: 'Body'});
        const res = await request(app).patch(`/documents/${body.id}`).send({title: 'New'});

        expect(res.status).toBe(200)
        expect(res.body).toMatchObject({title: 'New', content: 'Body'});
    })

    it('change invalid document', async () => {
        const res = await request(app).patch(`/documents/123`).send({title: 'New'});

        expect(res.status).toBe(404)
    })
})

describe('DELETE /documents/', () => {
    it('deletes a document', async () => {
        const body = await createDocument({title: 'Old', content: 'Body'});
        const deleteDoc = await request(app).delete(`/documents/${body.id}`);

        expect(deleteDoc.status).toBe(204)

        const res = await request(app).get(`/documents/${body.id}`);

        expect(res.status).toBe(404)
    })
})

describe('request id', () => {
    it('request id equals', async () => {
        const res = await request(app).get('/documents').set('X-Request-Id', 'trace-1')

        expect(res.get('X-Request-Id')).toBe('trace-1')
    })

    it('request id equals', async () => {
        const res = await request(app).get('/nope').set('X-Request-Id', 'trace-1')

        expect(res.status).toBe(404)
        expect(res.get('X-Request-Id')).toBe('trace-1')
    })
})
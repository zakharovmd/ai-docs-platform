import {beforeEach, describe, expect, it} from "vitest";
import {createTestApp} from "./helpers.ts";
import request from "supertest";

let app: ReturnType<typeof createTestApp>;

beforeEach(() => {
    app = createTestApp()
})

describe('headers check', () => {
    it('is x-powered-by not exist', async () => {
        const res = await request(app).get('/health')

        expect(res.get('x-powered-by')).toBeUndefined()
    })
})

describe('caching', () => {
    it('document doesnt change', async () => {
        await request(app).post('/v1/documents').send({title: 'test'})
        const getDoc = await request(app).get('/v1/documents')

        expect(getDoc.get('cache-control')).toBe('no-cache')
        expect(typeof getDoc.get('etag')).toBe('string')

        const getAnotherDoc = await request(app).get('/v1/documents').set('If-None-Match', getDoc.headers.etag)

        expect(getAnotherDoc.status).toBe(304)
        expect(getAnotherDoc.body).toEqual({})
    })

    it('document changed', async () => {
        const createDoc = await request(app).post('/v1/documents').send({title: 'test'})
        const getDoc = await request(app).get('/v1/documents')

        expect(getDoc.get('cache-control')).toBe('no-cache')
        expect(typeof getDoc.get('etag')).toBe('string')

       await request(app).patch(`/v1/documents/${createDoc.body.id}`).send({title: 'test_1'})

        const getAnotherDoc = await request(app).get('/v1/documents').set('If-None-Match', getDoc.headers.etag)

        expect(getAnotherDoc.status).toBe(200)
        expect(getAnotherDoc.headers.etag).not.toBe(getDoc.headers.etag)
    })
})
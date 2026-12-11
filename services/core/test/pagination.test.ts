import request from 'supertest';
import {describe, expect, it} from 'vitest';
import {createTestApp} from './helpers.ts';

describe('GET /v1/documents query validation', () => {
    it.each([
        ['limit=0', 'limit'],
        ['limit=101', 'limit'],
        ['limit=abc', 'limit'],
        ['limit=1.5', 'limit'],
        ['cursor=garbage', 'cursor'],
    ])('rejects ?%s with 400', async (query, field) => {
        const res = await request(createTestApp()).get(`/v1/documents?${query}`);

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(res.body.error.details[0].field).toBe(field);
    });
});

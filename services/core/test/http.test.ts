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
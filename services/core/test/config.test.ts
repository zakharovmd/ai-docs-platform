import {describe, expect, it} from "vitest";
import {loadConfig} from "../src/config.ts";

describe('env test', () => {
    it('default is applied', async () => {
        const config = loadConfig({})

        expect(config).toMatchObject({
            NODE_ENV: "development",
            PORT: 3000,
            HOST: "127.0.0.1",
            LOG_LEVEL: "info",
            MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,
        })
    })

    it('load PORT correctly', async () => {
        const config = loadConfig({PORT: "4000"})

        expect(config).toMatchObject({PORT: 4000})
    })

    it('load PORT correctly', async () => {
        expect(() => loadConfig({PORT: 'abc'})).toThrow(/PORT/)
    })

    it('accepts HOST as an IPv4 or IPv6 address', async () => {
        expect(loadConfig({HOST: '0.0.0.0'}).HOST).toBe('0.0.0.0')
        expect(loadConfig({HOST: '::'}).HOST).toBe('::')
    })

    it.each(['abc', '999.1.1.1', ''])('rejects invalid HOST %j', async (host) => {
        expect(() => loadConfig({HOST: host})).toThrow(/HOST/)
    })

    it('load CORS_ORIGIN correctly', async () => {
        const config = loadConfig({CORS_ORIGINS: 'http://a.test, http://b.test,'})

        expect(config.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test'])
    })
})
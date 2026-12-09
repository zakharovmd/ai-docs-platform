import {describe, expect, it} from "vitest";
import {loadConfig} from "../src/config.ts";

describe('env test', () => {
    it('default is applied', async () => {
        const config = loadConfig({})

        expect(config).toMatchObject({
            NODE_ENV: "development",
            PORT: 3000,
            LOG_LEVEL: "info",
        })
    })

    it('load PORT correctly', async () => {
        const config = loadConfig({PORT: "4000"})

        expect(config).toMatchObject({PORT: 4000})
    })

    it('load PORT correctly', async () => {

        expect(() => loadConfig({ PORT: 'abc' })).toThrow(/PORT/)
    })
})
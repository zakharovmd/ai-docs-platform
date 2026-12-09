import {z} from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Config = z.infer<typeof envSchema>;

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => {
    const result = envSchema.safeParse(env)

    if (result.success) {
        return result.data
    } else {
        throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`)
    }
}

export const config = loadConfig()
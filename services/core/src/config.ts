import {z} from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    CORS_ORIGINS: z.string().default('http://localhost:5173')
        .transform((value) => value.split(',')
            .map((origin) => origin.trim()).filter((origin) => origin !== '')),
    MAX_FILE_SIZE_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
    FILES_DIR: z.string().min(1).default('./data/files'),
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
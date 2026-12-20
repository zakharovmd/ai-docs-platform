import {pino} from 'pino';
import {config} from "./config.ts";

export const logger = pino({
    level: config.LOG_LEVEL ?? 'info',
    transport: config.NODE_ENV === 'development' ? {target: 'pino-pretty'} : undefined,
});
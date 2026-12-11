import {z} from 'zod';
import {createDocSchema, listDocsQuerySchema, updateDocSchema} from './documents/documents.schemas.ts';

// Request schemas come from zod: one source of truth for validation and documentation.
const toSchema = (schema: z.ZodType) => z.toJSONSchema(schema, {io: 'input'});

// Every field of the query schema becomes one query parameter.
const listQuery = toSchema(listDocsQuerySchema);
const listParameters = Object.entries(listQuery.properties ?? {}).map(([name, schema]) => ({
    name,
    in: 'query',
    required: false,
    schema,
}));

const idParameter = {name: 'id', in: 'path', required: true, schema: {type: 'string', format: 'uuid'}};

const ref = (name: string) => ({$ref: `#/components/schemas/${name}`});
const json = (schema: object) => ({content: {'application/json': {schema}}});
const errorResponse = (description: string) => ({description, ...json(ref('Error'))});

export const openApiDocument = {
    openapi: '3.1.0',
    info: {title: 'AI Docs Platform: core API', version: '1.0.0'},
    paths: {
        '/v1/documents': {
            get: {
                summary: 'List documents, newest last, with cursor pagination',
                parameters: listParameters,
                responses: {
                    200: {description: 'A page of documents', ...json(ref('DocumentPage'))},
                    400: errorResponse('Invalid query parameters or cursor'),
                },
            },
            post: {
                summary: 'Create a document',
                parameters: [{
                    name: 'Idempotency-Key',
                    in: 'header',
                    required: false,
                    schema: {type: 'string'},
                    description: 'Repeat the request with the same key to get the original response',
                }],
                requestBody: {required: true, ...json(ref('CreateDocument'))},
                responses: {
                    201: {
                        description: 'Created',
                        headers: {Location: {description: 'URL of the new document', schema: {type: 'string'}}},
                        ...json(ref('Document')),
                    },
                    400: errorResponse('Validation error'),
                    422: errorResponse('Idempotency-Key reused with a different body'),
                },
            },
        },
        '/v1/documents/{id}': {
            get: {
                summary: 'Get a document',
                parameters: [idParameter],
                responses: {
                    200: {description: 'The document', ...json(ref('Document'))},
                    404: errorResponse('Not found'),
                },
            },
            patch: {
                summary: 'Update some fields of a document',
                parameters: [idParameter],
                requestBody: {required: true, ...json(ref('UpdateDocument'))},
                responses: {
                    200: {description: 'The updated document', ...json(ref('Document'))},
                    400: errorResponse('Validation error'),
                    404: errorResponse('Not found'),
                },
            },
            delete: {
                summary: 'Delete a document',
                parameters: [idParameter],
                responses: {
                    204: {description: 'Deleted'},
                    404: errorResponse('Not found'),
                },
            },
        },
    },
    components: {
        schemas: {
            Document: {
                type: 'object',
                required: ['id', 'title', 'content', 'createdAt', 'updatedAt'],
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    title: {type: 'string'},
                    content: {type: 'string'},
                    createdAt: {type: 'string', format: 'date-time'},
                    updatedAt: {type: 'string', format: 'date-time'},
                },
            },
            DocumentPage: {
                type: 'object',
                required: ['data', 'nextCursor'],
                properties: {
                    data: {type: 'array', items: ref('Document')},
                    nextCursor: {type: ['string', 'null'], description: 'Pass as `cursor` to get the next page; null on the last page'},
                },
            },
            CreateDocument: toSchema(createDocSchema),
            UpdateDocument: toSchema(updateDocSchema),
            Error: {
                type: 'object',
                required: ['error'],
                properties: {
                    error: {
                        type: 'object',
                        required: ['code', 'message'],
                        properties: {
                            code: {type: 'string', examples: ['VALIDATION_ERROR']},
                            message: {type: 'string'},
                            details: {
                                type: 'array',
                                items: {
                                    type: 'object',
                                    properties: {field: {type: 'string'}, message: {type: 'string'}},
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};

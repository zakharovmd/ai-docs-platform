import {z} from 'zod';
import {createDocSchema, listDocsQuerySchema, updateDocSchema} from './documents/documents.schemas.ts';

// OpenAPI document of the core API, served as JSON at /openapi.json and as Swagger UI at /docs.
//
// Structure: openapi (format version) → info (about this API) → paths (endpoints)
// → components (reusable parts referenced with $ref).
// Data shapes are JSON Schema: type, properties, required, format, minLength, items, enum...

// Request schemas come from zod: one source of truth for validation and documentation.
// io: 'input' describes what the client sends, so fields with a default are optional.
const toSchema = (schema: z.ZodType) => z.toJSONSchema(schema, {io: 'input'});

// A parameter is anything except the body. `in` says where it is: path | query | header | cookie.
// Every field of the query schema becomes one query parameter.
const listQuery = toSchema(listDocsQuerySchema);
const listParameters = Object.entries(listQuery.properties ?? {}).map(([name, schema]) => ({
    name,
    in: 'query',
    required: false,
    schema,
}));

const idParameter = {name: 'id', in: 'path', required: true, schema: {type: 'string', format: 'uuid'}};

// $ref points to a part of this document, like an import: '#/components/schemas/Document'.
const ref = (name: string) => ({$ref: `#/components/schemas/${name}`});
// Body of a request or response: content type → schema of the body.
const json = (schema: object) => ({content: {'application/json': {schema}}});
const errorResponse = (description: string) => ({description, ...json(ref('Error'))});

export const openApiDocument = {
    // Version of the OpenAPI format, not of our API.
    openapi: '3.1.0',
    // Name and version of our API: the header of Swagger UI.
    info: {title: 'AI Docs Platform: core API', version: '1.0.0'},
    // Endpoints: path → HTTP method (lower case) → operation.
    // An operation has summary, parameters, requestBody and responses keyed by status code.
    // Path parameters are written as {id}, not :id as in Express.
    paths: {
        '/v1/documents': {
            get: {
                summary: 'List documents, newest last, with cursor pagination',
                description: 'Returns only non-archived documents by default; `archived=true` returns only archived ones.',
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
                    // Every response needs a description; headers and content are optional.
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
                    409: errorResponse('Document is archived (DOCUMENT_ARCHIVED)'),
                },
            },
            delete: {
                summary: 'Delete a document',
                description: 'Also deletes the attached file.',
                parameters: [idParameter],
                responses: {
                    204: {description: 'Deleted'}, // no content: the response has no body
                    404: errorResponse('Not found'),
                },
            },
        },
        '/v1/documents/{id}/archive': {
            post: {
                summary: 'Archive a document',
                description: 'Safe to retry: archiving again returns the document with its first archivedAt.',
                parameters: [idParameter],
                responses: {
                    200: {description: 'The archived document', ...json(ref('Document'))},
                    404: errorResponse('Not found'),
                },
            },
        },
        '/v1/documents/{id}/file': {
            put: {
                summary: 'Attach a file to a document',
                description: 'One file per document: a new upload replaces the previous one. '
                    + 'PDF, TXT or Markdown; the content must match the extension. '
                    + 'The size limit is set by MAX_FILE_SIZE_BYTES (10 MB by default).',
                parameters: [idParameter],
                requestBody: {
                    required: true,
                    content: {
                        'multipart/form-data': {
                            schema: {
                                type: 'object',
                                required: ['file'],
                                properties: {file: {type: 'string', format: 'binary'}},
                            },
                        },
                    },
                },
                responses: {
                    200: {description: 'The attached file', ...json(ref('DocumentFile'))},
                    400: errorResponse('No file in the `file` field'),
                    404: errorResponse('Document not found'),
                    409: errorResponse('Document is archived (DOCUMENT_ARCHIVED)'),
                    413: errorResponse('File is too large (FILE_TOO_LARGE)'),
                    415: errorResponse('Not a PDF, TXT or Markdown file, or the content does not match the extension (UNSUPPORTED_FILE_TYPE)'),
                },
            },
            get: {
                summary: 'Download the attached file',
                description: 'Sent as an attachment under its original name (Content-Disposition, UTF-8 safe).',
                parameters: [idParameter],
                responses: {
                    200: {
                        description: 'The file',
                        headers: {'Content-Disposition': {description: 'attachment with the original file name', schema: {type: 'string'}}},
                        content: Object.fromEntries(['application/pdf', 'text/plain', 'text/markdown']
                            .map((type) => [type, {schema: {type: 'string', format: 'binary'}}])),
                    },
                    404: errorResponse('Document or file not found'),
                },
            },
        },
    },
    // Reusable parts. Schemas are described once and referenced with $ref.
    // Parameters, responses and security schemes (auth) can live here too.
    components: {
        schemas: {
            // Written by hand: a document is a TS type, there is no zod schema for responses.
            Document: {
                type: 'object',
                required: ['id', 'title', 'content', 'createdAt', 'updatedAt', 'archivedAt'],
                properties: {
                    id: {type: 'string', format: 'uuid'},
                    title: {type: 'string'},
                    content: {type: 'string'},
                    createdAt: {type: 'string', format: 'date-time'},
                    updatedAt: {type: 'string', format: 'date-time'},
                    archivedAt: {type: ['string', 'null'], format: 'date-time', description: 'When the document was archived; null if it is not archived'},
                },
            },
            DocumentFile: {
                type: 'object',
                required: ['name', 'size', 'contentType', 'uploadedAt'],
                properties: {
                    name: {type: 'string', description: 'Original file name'},
                    size: {type: 'integer', description: 'Size in bytes'},
                    contentType: {type: 'string', examples: ['application/pdf']},
                    uploadedAt: {type: 'string', format: 'date-time'},
                },
            },
            DocumentPage: {
                type: 'object',
                required: ['data', 'nextCursor'],
                properties: {
                    data: {type: 'array', items: ref('Document')},
                    // OpenAPI 3.1: a list of types means "string or null".
                    nextCursor: {type: ['string', 'null'], description: 'Pass as `cursor` to get the next page; null on the last page'},
                },
            },
            // Generated from zod: add a rule to the schema and it appears here.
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

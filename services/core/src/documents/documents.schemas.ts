import {z} from "zod";

const documentFields = z.object(
    {
        title: z.string({error: 'must be a string'}).trim().min(1, 'must be a non empty string'),
        content: z.string({error: 'must be a string'}
        )
    });

export const listDocsQuerySchema = z.object(
    {
        search: z.string({error: 'must be a string'}).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        cursor: z.string({error: 'must be a string'}).optional(),
        // z.stringbool, not z.coerce.boolean: the latter turns "false" into true.
        archived: z.stringbool({error: 'must be true or false'}).default(false),
    },
)

export const createDocSchema = documentFields.extend({
    content: documentFields.shape.content.default(''),
});
export const updateDocSchema = documentFields.partial();

export type CreateDocInput = z.infer<typeof createDocSchema>;
export type UpdateDocInput = z.infer<typeof updateDocSchema>;
export type ListDocsQuery = z.infer<typeof listDocsQuerySchema>;
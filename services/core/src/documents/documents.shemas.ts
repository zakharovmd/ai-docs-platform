import {z} from "zod";

const documentFields = z.object(
    {
        title: z.string({error: 'must be a string'}).trim().min(1, 'must be a non empty string'),
        content: z.string({error: 'must be a string'}
        )
    });

export const createDocSchema = documentFields.extend({
    content: documentFields.shape.content.default(''),
});
export const updateDocSchema = documentFields.partial();

export type CreateDocInput = z.infer<typeof createDocSchema>;
export type UpdateDocInput = z.infer<typeof updateDocSchema>;
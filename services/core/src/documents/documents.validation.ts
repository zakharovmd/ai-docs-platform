import {ValidationError} from "../errors.ts";


type FieldError = { field: string; message: string };

const bodyValidation = (body: unknown) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new ValidationError([{field: 'body', message: 'must be a JSON object'}])
    }
}

export const parseCreateDoc = (body: unknown) => {
    const errors: FieldError[] = [];
    let rawTitle: string = ''
    let rawContent: string = ''

    bodyValidation(body)

    const {title, content} = body as Record<string, unknown>;
    if (!title || typeof title !== "string" || title.trim().length === 0) {
        errors.push({field: 'title', message: 'title must be a non-empty string'});

    } else {
        rawTitle = title.trim();
    }

    if (content !== undefined && typeof content !== "string") {
        errors.push({field: 'content', message: 'Invalid content'});

    } else {
        rawContent = content ?? ''
    }


    if (errors.length > 0) throw new ValidationError(errors)

    return {title: rawTitle, content: rawContent};
}

export const parseUpdateDoc = (body: unknown) => {
    const errors: FieldError[] = [];
    const result: { title?: string; content?: string } = {}

    bodyValidation(body)

    const {title, content} = body as Record<string, unknown>;
    if (title !== undefined && typeof title !== "string") {
        errors.push({field: 'title', message: 'title must be a string'});

    } else if (title?.trim().length === 0) {
        errors.push({
            field: 'title', message: 'title must be a non-empty string'
        });
    } else {
        result.title = title?.trim()
    }

    if (content !== undefined && typeof content !== "string") {
        errors.push({field: 'content', message: 'content must be a string'});
    } else {
        result.content = content
    }

    if (errors.length > 0) throw new ValidationError(errors)

    return result;
}
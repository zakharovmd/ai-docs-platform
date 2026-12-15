import {extname} from 'node:path';
import {UnsupportedMediaTypeError} from '../errors.ts';

const PDF_SIGNATURE = Buffer.from('%PDF-', 'latin1');

const CONTENT_TYPES: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
};

// Text formats have no signature: accept only valid UTF-8 without NUL bytes,
// which rules out PDFs, executables, archives and images renamed to .txt/.md.
function isText(data: Buffer): boolean {
    if (data.includes(0) || data.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)) {
        return false;
    }
    try {
        new TextDecoder('utf-8', {fatal: true}).decode(data);
        return true;
    } catch {
        return false;
    }
}

// Returns the Content-Type for an allowed file, checking that the bytes match the extension.
export function detectFileType(name: string, data: Buffer): string {
    const extension = extname(name).toLowerCase();
    const contentType = CONTENT_TYPES[extension];
    if (contentType === undefined) {
        throw new UnsupportedMediaTypeError('Only PDF, TXT and Markdown files are allowed');
    }
    const matches = extension === '.pdf'
        ? data.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)
        : isText(data);
    if (!matches) {
        throw new UnsupportedMediaTypeError(`File content does not match the ${extension} extension`);
    }
    return contentType;
}

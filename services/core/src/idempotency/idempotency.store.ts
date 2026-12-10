export type StoredResponse = { fingerprint: string; status: number; location: string; body: unknown };

export interface IdempotencyStore {
    get(key: string): StoredResponse | undefined;

    save(key: string, response: StoredResponse): void;
}

export function createInMemoryIdempotencyStore(): IdempotencyStore {
    const responses = new Map<string, StoredResponse>();
    return {
        get(key) {
            return responses.get(key);
        },
        save(key, response) {
            responses.set(key, response);
        },
    };
}


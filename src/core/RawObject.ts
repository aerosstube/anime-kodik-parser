export class RawObject {
    private readonly data: Record<string, unknown>;

    private constructor(data: Record<string, unknown>) {
        this.data = data;
    }

    /** Массив тоже подходит: эндпоинт translations отвечает списком, и его нужно вернуть как есть. */
    static from(value: unknown): RawObject | null {
        return typeof value === 'object' && value !== null ? new RawObject(value as Record<string, unknown>) : null;
    }

    static parse(text: string): RawObject | null {
        try {
            const parsed: unknown = JSON.parse(text);
            return RawObject.from(parsed);
        } catch {
            return null;
        }
    }

    has(key: string): boolean {
        return key in this.data;
    }

    value(key: string): unknown {
        return this.data[key];
    }

    text(key: string): string | null {
        const value = this.data[key];
        return typeof value === 'string' ? value : null;
    }

    list(key: string): readonly unknown[] {
        const value = this.data[key];
        return Array.isArray(value) ? value : [];
    }

    child(key: string): RawObject | null {
        return RawObject.from(this.data[key]);
    }

    keys(): string[] {
        return Object.keys(this.data);
    }

    unwrap(): Record<string, unknown> {
        return this.data;
    }
}

import { RawObject } from '../core/RawObject';

export interface ResultField {
    readonly name: string;
    read(title: RawObject): unknown;
}

export class CopiedField implements ResultField {
    readonly name: string;

    constructor(name: string) {
        this.name = name;
    }

    read(title: RawObject): unknown {
        return title.value(this.name);
    }
}

export class NullableField implements ResultField {
    readonly name: string;

    constructor(name: string) {
        this.name = name;
    }

    read(title: RawObject): unknown {
        return title.value(this.name) ?? null;
    }
}

export class RemainderField implements ResultField {
    readonly name: string;
    private readonly claimed: ReadonlySet<string>;

    constructor(name: string, claimed: ReadonlySet<string>) {
        this.name = name;
        this.claimed = claimed;
    }

    read(title: RawObject): Record<string, unknown> {
        const remainder: Record<string, unknown> = {};
        for (const key of title.keys()) {
            if (!this.claimed.has(key)) {
                remainder[key] = title.value(key);
            }
        }
        return remainder;
    }
}

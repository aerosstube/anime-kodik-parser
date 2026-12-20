import { ApiField, ApiParameter } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { RawObject } from '../core/RawObject';
import { NoResults } from '../errors';

export class ApiPayload {
    private readonly answer: RawObject;

    constructor(answer: RawObject) {
        this.answer = answer;
    }

    json(): Record<string, unknown> {
        return this.answer.unwrap();
    }

    ensureNotEmpty(): this {
        if (this.answer.value(ApiField.total) === 0) {
            throw new NoResults(Messages.emptyAnswer);
        }
        return this;
    }

    total(): number {
        const total = this.answer.value(ApiField.total);
        return typeof total === 'number' ? total : 0;
    }

    time(): string {
        return this.answer.text(ApiField.time) ?? '';
    }

    results(): readonly unknown[] {
        return this.answer.list(ApiField.results);
    }

    titles(): RawObject[] {
        return this.results()
            .map((item) => RawObject.from(item))
            .filter((item): item is RawObject => item !== null);
    }

    nextCursor(): string | null {
        const address = this.answer.text(ApiField.nextPage);
        if (!address) {
            return null;
        }
        const query = address.slice(address.indexOf('?') + 1);
        return new URLSearchParams(query).get(ApiParameter.next) || null;
    }
}

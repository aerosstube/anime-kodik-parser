import { RawObject } from '../core/RawObject';

export class UrlParams {
    private readonly values: RawObject;

    constructor(values: RawObject) {
        this.values = values;
    }

    /** Отсутствующее поле уходит пустым, как пустой ref на записанных страницах. */
    field(name: string): string {
        const value = this.values.value(name);
        return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
    }
}

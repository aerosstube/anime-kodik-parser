export class FormParameters {
    private readonly entries: ReadonlyMap<string, string>;

    private constructor(entries: ReadonlyMap<string, string>) {
        this.entries = entries;
    }

    static empty(): FormParameters {
        return new FormParameters(new Map());
    }

    /** null и undefined означают «параметр не задан». Повторное имя меняет значение, место в порядке остаётся прежним. */
    with(name: string, value: unknown): FormParameters {
        if (value === null || value === undefined) {
            return this;
        }
        return new FormParameters(new Map(this.entries).set(name, String(value)));
    }

    withAll(values: Readonly<Record<string, unknown>>): FormParameters {
        return Object.entries(values).reduce<FormParameters>((form, [name, value]) => form.with(name, value), this);
    }

    concat(other: FormParameters): FormParameters {
        return [...other.entries].reduce<FormParameters>((form, [name, value]) => form.with(name, value), this);
    }

    toBody(): URLSearchParams {
        return new URLSearchParams([...this.entries]);
    }
}

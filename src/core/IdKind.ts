import { IdParameters, IdTypes } from '../config/KodikService';

export class IdKind {
    private static readonly known: readonly IdKind[] = IdTypes.map((parameters) => new IdKind(parameters));

    private readonly parameters: IdParameters;

    private constructor(parameters: IdParameters) {
        this.parameters = parameters;
    }

    static find(name: string): IdKind | undefined {
        return IdKind.known.find((kind) => kind.name === name);
    }

    static names(): string[] {
        return IdKind.known.map((kind) => kind.name);
    }

    get name(): string {
        return this.parameters.name;
    }

    get searchParameter(): string {
        return this.parameters.searchParameter;
    }

    get playerParameter(): string {
        return this.parameters.playerParameter;
    }
}

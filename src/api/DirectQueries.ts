import { FormParameters } from '../core/FormParameters';
import { ApiPayload } from './ApiPayload';
import { KodikApi } from './KodikApi';

type Arguments = Readonly<Record<string, unknown>>;

export class DirectQueries {
    private readonly api: KodikApi;

    constructor(api: KodikApi) {
        this.api = api;
    }

    async run(endpoint: string, ...groups: Arguments[]): Promise<ApiPayload> {
        const parameters = groups.reduce((form, group) => form.withAll(group), FormParameters.empty());
        const payload = await this.api.query(endpoint, parameters);
        return payload.ensureNotEmpty();
    }
}

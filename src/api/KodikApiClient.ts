import { ApiParameter } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { AnswerReader } from '../core/AnswerReader';
import { Credentials } from '../core/Credentials';
import { FormParameters } from '../core/FormParameters';
import { ServiceChannel } from '../core/ServiceChannel';
import { ApiEndpoint } from './ApiEndpoint';
import { ApiPayload } from './ApiPayload';
import { KodikApi } from './KodikApi';

export class KodikApiClient implements KodikApi {
    private readonly channel: ServiceChannel;
    private readonly reader: AnswerReader;
    private readonly credentials: Credentials;

    constructor(channel: ServiceChannel, reader: AnswerReader, credentials: Credentials) {
        this.channel = channel;
        this.reader = reader;
        this.credentials = credentials;
    }

    async query(endpoint: string, parameters: FormParameters): Promise<ApiPayload> {
        const token = this.credentials.token();
        const target = ApiEndpoint.parse(endpoint);
        const form = FormParameters.empty().with(ApiParameter.token, token).concat(parameters);
        const body = await this.channel.submit(target.url(), form, Messages.apiFailed);
        return new ApiPayload(this.reader.read(body));
    }
}

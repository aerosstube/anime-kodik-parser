import { ServiceError } from '../errors';
import { HttpRequest, HttpTransport } from '../http/HttpTransport';
import { ReplyBody } from '../http/ReplyBody';
import { TransportFailure } from '../http/TransportFailure';
import { FormParameters } from './FormParameters';

export type FailureDescription = (status: number | null) => string;

export class ServiceChannel {
    private readonly transport: HttpTransport;

    constructor(transport: HttpTransport) {
        this.transport = transport;
    }

    get(url: string, describe: FailureDescription): Promise<ReplyBody> {
        return this.exchange({ method: 'GET', url }, describe);
    }

    submit(url: string, form: FormParameters, describe: FailureDescription): Promise<ReplyBody> {
        return this.exchange({ method: 'POST', url, body: form.toBody() }, describe);
    }

    private async exchange(request: HttpRequest, describe: FailureDescription): Promise<ReplyBody> {
        try {
            const reply = await this.transport.send(request);
            return reply.body;
        } catch (error) {
            if (error instanceof TransportFailure) {
                throw new ServiceError(describe(error.status), { cause: error.origin });
            }
            throw error;
        }
    }
}

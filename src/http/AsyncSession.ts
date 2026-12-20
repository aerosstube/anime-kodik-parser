import { composition } from '../composition/CompositionRoot';
import { RequestOptions } from '../types';
import { HttpRequest, HttpTransport } from './HttpTransport';
import { Response } from './Response';
import { TransportFailure } from './TransportFailure';

export class AsyncSession {
    private readonly transport: HttpTransport = composition.http();

    get(url: string, options: RequestOptions = {}): Promise<Response> {
        return this.exchange({ method: 'GET', url, headers: options.headers, timeout: options.timeout });
    }

    post(url: string, options: RequestOptions & { data?: unknown } = {}): Promise<Response> {
        return this.exchange({
            method: 'POST',
            url,
            headers: options.headers,
            timeout: options.timeout,
            body: options.data,
        });
    }

    private async exchange(request: HttpRequest): Promise<Response> {
        try {
            const reply = await this.transport.send(request);
            return new Response(reply.status, reply.body.text(), request.url);
        } catch (error) {
            // Наружу уходит исходная ошибка HTTP-библиотеки, без обёртки.
            throw error instanceof TransportFailure ? error.origin : error;
        }
    }
}

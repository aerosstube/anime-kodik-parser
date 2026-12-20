import { ReplyBody } from './ReplyBody';

export type HttpMethod = 'GET' | 'POST';

export interface HttpRequest {
    readonly method: HttpMethod;
    readonly url: string;
    readonly headers?: Readonly<Record<string, string>>;
    readonly timeout?: number;
    readonly body?: unknown;
}

export interface HttpReply {
    readonly status: number;
    readonly body: ReplyBody;
}

export interface HttpTransport {
    /** Отклоняется только экземпляром TransportFailure: так потребители не зависят от HTTP-библиотеки. */
    send(request: HttpRequest): Promise<HttpReply>;
}

import http from 'node:http';
import https from 'node:https';
import type { AddressInfo } from 'node:net';

/** Запрос, который библиотека отправила в сеть. */
export interface SeenRequest {
    readonly method: string;
    /** Запрос отправлен по https. */
    readonly secure: boolean;
    readonly host: string;
    readonly path: string;
    readonly query: Record<string, string>;
    /** Поля тела, если оно отправлено как форма. */
    readonly form: Record<string, string>;
    readonly body: string;
    readonly headers: http.IncomingHttpHeaders;
}

export interface Reply {
    readonly status?: number;
    readonly type?: string;
    readonly body?: string;
    /** Оборвать соединение, не отвечая. */
    readonly drop?: boolean;
}

export type Responder = Reply | ((request: SeenRequest) => Reply);

interface Route {
    readonly method: string;
    readonly host: string;
    readonly path: string | RegExp;
    readonly responder: Responder;
}

type Callback = (response: http.IncomingMessage) => void;

const HOST_HEADER = 'x-fake-kodik-host';
const SCHEME_HEADER = 'x-fake-kodik-scheme';

export const json = (value: unknown, status = 200): Reply => ({
    status,
    type: 'application/json',
    body: JSON.stringify(value),
});

export const html = (body: string, status = 200): Reply => ({ status, type: 'text/html; charset=utf-8', body });

export const javascript = (body: string): Reply => ({ status: 200, type: 'application/javascript', body });

export const failure = (status: number): Reply => html(`<html><body><h1>${status}</h1></body></html>`, status);

export const dropped: Reply = { drop: true };

/**
 * Подставной Kodik. Перехватывает модули http и https текущего процесса и отвечает
 * на запросы библиотеки заранее заданными ответами, в настоящую сеть ничего не уходит.
 * Работает с любой реализацией пакета, которая ходит в сеть через http и https (так делает axios).
 */
export class FakeKodik {
    /** Запросы с последнего reset() в порядке отправки. */
    readonly requests: SeenRequest[] = [];
    /** Запросы, для которых ответ не был задан. В исправном тесте их нет. */
    readonly unanswered: SeenRequest[] = [];

    private readonly routes: Route[] = [];
    private readonly server = http.createServer((incoming, outgoing) => this.serve(incoming, outgoing));
    private readonly native = { request: http.request, get: http.get, secureRequest: https.request, secureGet: https.get };
    private port = 0;

    async start(): Promise<void> {
        await new Promise<void>((resolve) => this.server.listen(0, '127.0.0.1', resolve));
        this.port = (this.server.address() as AddressInfo).port;
        const through = (scheme: string) => {
            const request = (...args: unknown[]): http.ClientRequest => this.redirect(scheme, args);
            const get = (...args: unknown[]): http.ClientRequest => {
                const sent = this.redirect(scheme, args);
                sent.end();
                return sent;
            };
            return { request, get };
        };
        Object.assign(http, through('http'));
        Object.assign(https, through('https'));
    }

    async stop(): Promise<void> {
        Object.assign(http, { request: this.native.request, get: this.native.get });
        Object.assign(https, { request: this.native.secureRequest, get: this.native.secureGet });
        await new Promise<void>((resolve) => this.server.close(() => resolve()));
    }

    /** Забывает заданные ответы и увиденные запросы. */
    reset(): void {
        this.routes.length = 0;
        this.requests.length = 0;
        this.unanswered.length = 0;
    }

    /** Задаёт ответ на GET. Если подходят несколько ответов, действует заданный последним. */
    get(host: string, path: string | RegExp, responder: Responder): this {
        this.routes.push({ method: 'GET', host, path, responder });
        return this;
    }

    /** Задаёт ответ на POST. Если подходят несколько ответов, действует заданный последним. */
    post(host: string, path: string | RegExp, responder: Responder): this {
        this.routes.push({ method: 'POST', host, path, responder });
        return this;
    }

    /** Запросы к одному адресу, например sent('POST', 'kodik-api.com', '/search'). */
    sent(method: string, host: string, path: string): SeenRequest[] {
        return this.requests.filter((request) => request.method === method && request.host === host && request.path === path);
    }

    /** Список запросов в виде строк "GET host/path" для сравнения последовательности. */
    log(): string[] {
        return this.requests.map((request) => `${request.method} ${request.host}${request.path}`);
    }

    private redirect(scheme: string, args: unknown[]): http.ClientRequest {
        const address = typeof args[0] === 'string' || args[0] instanceof URL ? new URL(String(args[0])) : null;
        const given = args.find((value): value is http.RequestOptions => typeof value === 'object' && value !== null && !(value instanceof URL)) ?? {};
        const callback = args.find((value): value is Callback => typeof value === 'function');
        const host = String(given.hostname ?? given.host ?? address?.hostname ?? 'localhost').replace(/:\d+$/, '');
        const headers = Array.isArray(given.headers) ? {} : given.headers;
        return this.native.request(
            {
                method: given.method ?? 'GET',
                host: '127.0.0.1',
                port: this.port,
                path: given.path ?? (address ? address.pathname + address.search : '/'),
                headers: { ...headers, [HOST_HEADER]: host, [SCHEME_HEADER]: scheme },
                agent: false,
            },
            callback,
        );
    }

    private serve(incoming: http.IncomingMessage, outgoing: http.ServerResponse): void {
        const chunks: Buffer[] = [];
        incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
        incoming.on('end', () => {
            const request = this.describe(incoming, Buffer.concat(chunks).toString('utf8'));
            this.requests.push(request);
            const reply = this.replyTo(request);
            if (reply.drop) {
                incoming.socket.destroy();
                return;
            }
            outgoing.writeHead(reply.status ?? 200, { 'content-type': reply.type ?? 'text/plain; charset=utf-8' });
            outgoing.end(reply.body ?? '');
        });
    }

    private describe(incoming: http.IncomingMessage, body: string): SeenRequest {
        const host = String(incoming.headers[HOST_HEADER] ?? '');
        const address = new URL(incoming.url ?? '/', `https://${host}`);
        const headers = { ...incoming.headers };
        delete headers[HOST_HEADER];
        delete headers[SCHEME_HEADER];
        const isForm = String(headers['content-type'] ?? '').includes('x-www-form-urlencoded');
        return {
            method: incoming.method ?? 'GET',
            secure: incoming.headers[SCHEME_HEADER] === 'https',
            host,
            path: address.pathname,
            query: Object.fromEntries(address.searchParams),
            form: isForm ? Object.fromEntries(new URLSearchParams(body)) : {},
            body,
            headers,
        };
    }

    private replyTo(request: SeenRequest): Reply {
        const route = [...this.routes].reverse().find(
            (candidate) =>
                candidate.method === request.method &&
                candidate.host === request.host &&
                (typeof candidate.path === 'string' ? candidate.path === request.path : candidate.path.test(request.path)),
        );
        if (route === undefined) {
            this.unanswered.push(request);
            return { status: 599, body: `Подставной Kodik не знает, что ответить на ${request.method} ${request.host}${request.path}` };
        }
        return typeof route.responder === 'function' ? route.responder(request) : route.responder;
    }
}

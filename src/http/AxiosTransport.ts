import axios, { AxiosInstance } from 'axios';
import { HttpReply, HttpRequest, HttpTransport } from './HttpTransport';
import { ReplyBody } from './ReplyBody';
import { TransportFailure } from './TransportFailure';

export class AxiosTransport implements HttpTransport {
    private readonly client: AxiosInstance;

    constructor(client: AxiosInstance = axios.create()) {
        this.client = client;
    }

    async send(request: HttpRequest): Promise<HttpReply> {
        try {
            const response = await this.client.request<unknown>({
                method: request.method,
                url: request.url,
                headers: request.headers,
                timeout: request.timeout,
                data: request.body,
            });
            return { status: response.status, body: new ReplyBody(response.data) };
        } catch (error) {
            throw new TransportFailure(this.statusOf(error), error);
        }
    }

    private statusOf(error: unknown): number | null {
        return axios.isAxiosError(error) && error.response ? error.response.status : null;
    }
}

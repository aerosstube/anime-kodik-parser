export class Response {
    readonly status: number;
    readonly status_code: number;
    readonly text: string;
    readonly url: string;

    constructor(status: number, text: string, url: string) {
        this.status = status;
        this.status_code = status;
        this.text = text;
        this.url = url;
    }

    json<T = unknown>(): T {
        return JSON.parse(this.text) as T;
    }
}

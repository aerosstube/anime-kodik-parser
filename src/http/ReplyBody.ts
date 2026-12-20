/** Тело ответа, как его отдал HTTP-клиент: разобранный JSON, а если тело не JSON - исходная строка. */
export class ReplyBody {
    private readonly content: unknown;

    constructor(content: unknown) {
        this.content = content;
    }

    value(): unknown {
        return this.content;
    }

    text(): string {
        if (typeof this.content === 'string') {
            return this.content;
        }
        return this.content === undefined ? '' : JSON.stringify(this.content);
    }
}

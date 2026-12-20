export class TransportFailure extends Error {
    readonly status: number | null;
    readonly origin: unknown;

    /**
     * @param status статус ответа либо null, если ответа не было
     * @param origin исходная ошибка HTTP-библиотеки, она уходит наружу как есть
     */
    constructor(status: number | null, origin: unknown) {
        super('HTTP transport failure');
        this.status = status;
        this.origin = origin;
    }
}

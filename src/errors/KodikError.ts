export interface KodikErrorOptions {
    cause?: unknown;
}

export class KodikError extends Error {
    cause?: unknown;

    constructor(message: string, options?: KodikErrorOptions) {
        super(message);
        this.name = new.target.name;
        if (options !== undefined && options.cause !== undefined) {
            this.cause = options.cause;
        }
        // V8 пишет первую строку стека в момент создания, когда name ещё равен "Error".
        if (typeof Error.captureStackTrace === 'function') {
            Error.captureStackTrace(this, new.target);
        }
    }
}

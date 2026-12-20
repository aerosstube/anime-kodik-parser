import { Messages } from '../config/Messages';
import { TokenError } from '../errors';

export class Credentials {
    private readonly value: string | null | undefined;

    constructor(value: string | null | undefined) {
        this.value = value;
    }

    token(): string {
        if (!this.value) {
            throw new TokenError(Messages.tokenMissing);
        }
        return this.value;
    }
}

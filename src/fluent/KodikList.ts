import { ApiAddress, ApiParameter } from '../config/KodikService';
import { Api } from './Api';

export class KodikList extends Api {
    constructor(token: string | null = null, allow_warnings: boolean = false, _args: Record<string, unknown> = {}) {
        super(token, allow_warnings, _args, ApiAddress.listEndpoint);
    }

    sort(value: string): this {
        this.args[ApiParameter.sort] = value;
        return this;
    }

    order(value: string): this {
        this.args[ApiParameter.order] = value;
        return this;
    }
}

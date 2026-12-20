import { ApiAddress } from '../config/KodikService';
import { Api } from './Api';

export class KodikSearch extends Api {
    constructor(token: string | null = null, allow_warnings: boolean = false, _args: Record<string, unknown> = {}) {
        super(token, allow_warnings, _args, ApiAddress.searchEndpoint);
    }
}

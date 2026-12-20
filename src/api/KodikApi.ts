import { FormParameters } from '../core/FormParameters';
import { ApiPayload } from './ApiPayload';

export interface KodikApi {
    query(endpoint: string, parameters: FormParameters): Promise<ApiPayload>;
}

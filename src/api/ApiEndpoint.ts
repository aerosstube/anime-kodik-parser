import { ApiAddress } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { PostArgumentsError } from '../errors';

export class ApiEndpoint {
    private readonly name: string;

    private constructor(name: string) {
        this.name = name;
    }

    static parse(name: string): ApiEndpoint {
        if (!ApiAddress.endpoints.includes(name)) {
            throw new PostArgumentsError(Messages.unknownEndpoint(ApiAddress.endpoints, name));
        }
        return new ApiEndpoint(name);
    }

    url(): string {
        return `${ApiAddress.origin}/${this.name}`;
    }
}

import { PlayerMarkup } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { UnexpectedBehavior } from '../errors';

export class PlayerScript {
    private readonly source: string;

    constructor(source: string) {
        this.source = source;
    }

    /** Сервис меняет путь запроса за ссылками, поэтому он читается из скрипта при каждом вызове. */
    linksPath(): string {
        const call = PlayerMarkup.linksCall.exec(this.source);
        const path = call === null ? '' : Buffer.from(call[1], 'base64').toString('utf8');
        if (path === '') {
            throw new UnexpectedBehavior(Messages.linksCallMissing);
        }
        return path;
    }
}

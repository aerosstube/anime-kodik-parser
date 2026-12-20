import { ApiParameter, PlayerLookup } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { AnswerReader } from '../core/AnswerReader';
import { Credentials } from '../core/Credentials';
import { IdKind } from '../core/IdKind';
import { ServiceChannel } from '../core/ServiceChannel';
import { NoResults, UnexpectedBehavior } from '../errors';
import { PlayerAddress } from './PlayerAddress';

export class PlayerLocator {
    private readonly channel: ServiceChannel;
    private readonly reader: AnswerReader;
    private readonly credentials: Credentials;

    constructor(channel: ServiceChannel, reader: AnswerReader, credentials: Credentials) {
        this.channel = channel;
        this.reader = reader;
        this.credentials = credentials;
    }

    async locate(kind: IdKind, id: string | number): Promise<PlayerAddress> {
        const body = await this.channel.get(this.lookupUrl(kind, id), () => Messages.playerLookupFailed);
        const answer = this.reader.read(body);
        if (answer.value(PlayerLookup.foundField) !== true) {
            throw new NoResults(Messages.noPlayerData(kind.name, id));
        }
        const address = PlayerAddress.parse(answer.text(PlayerLookup.linkField) ?? '');
        if (address === null) {
            throw new UnexpectedBehavior(Messages.unexpectedAnswer);
        }
        return address;
    }

    private lookupUrl(kind: IdKind, id: string | number): string {
        const finder = `${PlayerLookup.finderUrl}?${kind.playerParameter}=${id}`;
        return [
            `${PlayerLookup.url}?${PlayerLookup.fixedQuery}`,
            `${PlayerLookup.urlParameter}=${encodeURIComponent(finder)}`,
            `${ApiParameter.token}=${encodeURIComponent(this.credentials.token())}`,
            `${kind.playerParameter}=${encodeURIComponent(id)}`,
        ].join('&');
    }
}

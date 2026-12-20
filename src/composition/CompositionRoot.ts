import { DirectQueries } from '../api/DirectQueries';
import { KodikApiClient } from '../api/KodikApiClient';
import { AnimeResultMapper } from '../catalog/AnimeResultMapper';
import { CatalogService } from '../catalog/CatalogService';
import { AnswerReader } from '../core/AnswerReader';
import { Credentials } from '../core/Credentials';
import { ServiceChannel } from '../core/ServiceChannel';
import { AxiosTransport } from '../http/AxiosTransport';
import { HttpTransport } from '../http/HttpTransport';
import { LinkDecoder } from '../player/LinkDecoder';
import { PlayerLocator } from '../player/PlayerLocator';
import { PlayerService } from '../player/PlayerService';
import { PlayerSite } from '../player/PlayerSite';

export interface ParserServices {
    readonly credentials: Credentials;
    readonly queries: DirectQueries;
    readonly catalog: CatalogService;
    readonly player: PlayerService;
}

/** Единственное место, где собирается граф объектов. Публичные фасады получают зависимости отсюда. */
export class CompositionRoot {
    private readonly transport: HttpTransport;
    private readonly channel: ServiceChannel;
    private readonly reader = new AnswerReader();
    private readonly mapper = AnimeResultMapper.standard();
    private readonly decoder = LinkDecoder.standard();

    constructor(transport: HttpTransport) {
        this.transport = transport;
        this.channel = new ServiceChannel(transport);
    }

    http(): HttpTransport {
        return this.transport;
    }

    credentials(token: string | null | undefined): Credentials {
        return new Credentials(token);
    }

    queries(token: string | null | undefined): DirectQueries {
        return new DirectQueries(this.api(this.credentials(token)));
    }

    parser(token: string | null | undefined): ParserServices {
        const credentials = this.credentials(token);
        const api = this.api(credentials);
        const locator = new PlayerLocator(this.channel, this.reader, credentials);
        return {
            credentials,
            queries: new DirectQueries(api),
            catalog: new CatalogService(api, this.mapper),
            player: new PlayerService(locator, new PlayerSite(this.channel), this.decoder),
        };
    }

    private api(credentials: Credentials): KodikApiClient {
        return new KodikApiClient(this.channel, this.reader, credentials);
    }
}

export const composition = new CompositionRoot(new AxiosTransport());

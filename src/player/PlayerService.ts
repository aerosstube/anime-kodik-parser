import { TranslationLabels } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { IdKind } from '../core/IdKind';
import { PostArgumentsError } from '../errors';
import { AnimeInfo } from '../types';
import { LinkDecoder } from './LinkDecoder';
import { LinksQuery } from './LinksQuery';
import { MediaLayout } from './MediaLayout';
import { PlayerAddress } from './PlayerAddress';
import { PlayerLocator } from './PlayerLocator';
import { PlayerPage } from './PlayerPage';
import { PlayerSite } from './PlayerSite';

interface OpenedPlayer {
    readonly address: PlayerAddress;
    readonly page: PlayerPage;
}

export class PlayerService {
    private readonly locator: PlayerLocator;
    private readonly site: PlayerSite;
    private readonly decoder: LinkDecoder;

    constructor(locator: PlayerLocator, site: PlayerSite, decoder: LinkDecoder) {
        this.locator = locator;
        this.site = site;
        this.decoder = decoder;
    }

    async info(id: string | number, idType: string): Promise<AnimeInfo> {
        const { page } = await this.open(id, idType);
        return { series_count: page.seriesCount(), translations: page.translations() };
    }

    async link(id: string | number, idType: string, episode: number, translationId: string): Promise<[string, number]> {
        const { address, page } = await this.open(id, idType);
        const signature = page.urlParams();
        const target = await this.translationPage(address, page, episode, translationId);
        const query = new LinksQuery(target.video(), signature);
        const script = await this.site.script(address.resolve(target.scriptReference()));
        const links = await this.site.links(address.resolve(script.linksPath()), query.form());
        const best = links.best();
        return [this.decoder.folder(best.source), best.quality];
    }

    private async open(id: string | number, idType: string): Promise<OpenedPlayer> {
        const kind = IdKind.find(idType);
        if (kind === undefined) {
            throw new PostArgumentsError(Messages.unknownIdType(idType));
        }
        const address = await this.locator.locate(kind, id);
        return { address, page: await this.site.mainPage(address.pageUrl()) };
    }

    /** Без подходящего перевода на странице остаётся та, что уже загружена. */
    private async translationPage(
        address: PlayerAddress,
        page: PlayerPage,
        episode: number,
        translationId: string,
    ): Promise<PlayerPage> {
        if (translationId === TranslationLabels.placeholderId) {
            return page;
        }
        const layout = MediaLayout.forEpisode(episode);
        const media = page.media(translationId, layout);
        return media === null ? page : this.site.translationPage(address.translationUrl(layout, media, episode));
    }
}

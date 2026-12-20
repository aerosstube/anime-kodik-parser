import { KodikApi } from '../api/KodikApi';
import { ApiAddress, ApiDefaults, ApiParameter } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { FormParameters } from '../core/FormParameters';
import { IdKind } from '../core/IdKind';
import { RawObject } from '../core/RawObject';
import { NoResults, PostArgumentsError } from '../errors';
import { AnimeResult } from '../types';
import { AnimeResultMapper } from './AnimeResultMapper';
import { ResultCollector } from './ResultCollector';
import { AnimeOnly, AnyTitle, TitleFilter } from './TitleFilter';

export interface TitleQuery {
    readonly title: string;
    readonly limit: number | null;
    readonly includeMaterialData: boolean;
    readonly animeStatus: string | null;
    readonly strict: boolean;
    readonly onlyAnime: boolean;
}

export interface ListQuery {
    readonly limitPerPage: number;
    readonly pages: number;
    readonly includeMaterialData: boolean;
    readonly animeStatus: string | null;
    readonly onlyAnime: boolean;
    readonly startFrom: string | null;
}

export class CatalogService {
    private readonly api: KodikApi;
    private readonly mapper: AnimeResultMapper;

    constructor(api: KodikApi, mapper: AnimeResultMapper) {
        this.api = api;
        this.mapper = mapper;
    }

    async search(query: TitleQuery): Promise<AnimeResult[]> {
        const parameters = FormParameters.empty()
            .with(ApiParameter.title, query.strict ? query.title + ApiDefaults.strictTitleSuffix : query.title)
            .with(ApiParameter.limit, query.limit ?? ApiDefaults.limit)
            .with(ApiParameter.withMaterialData, query.includeMaterialData)
            .with(ApiParameter.strict, query.strict)
            .with(ApiParameter.animeStatus, query.animeStatus);
        const titles = await this.find(parameters, Messages.nothingFoundByTitle(query.title));
        return this.collector(query.onlyAnime).add(titles).results();
    }

    async searchById(id: string | number, idType: string, limit: number | null): Promise<AnimeResult[]> {
        const kind = IdKind.find(idType);
        if (kind === undefined) {
            throw new PostArgumentsError(Messages.unsupportedSearchId(IdKind.names(), idType));
        }
        const parameters = FormParameters.empty()
            .with(kind.searchParameter, id)
            .with(ApiParameter.limit, limit ?? ApiDefaults.limit)
            .with(ApiParameter.withMaterialData, true);
        const titles = await this.find(parameters, Messages.nothingFoundById(idType, id));
        return this.collector(false).add(titles).results();
    }

    async list(query: ListQuery): Promise<[AnimeResult[], string | null]> {
        const parameters = FormParameters.empty()
            .with(ApiParameter.limit, query.limitPerPage)
            .with(ApiParameter.withMaterialData, query.includeMaterialData)
            .with(ApiParameter.animeStatus, query.animeStatus);
        const collector = this.collector(query.onlyAnime);
        let cursor = query.startFrom || null;
        let next: string | null = null;
        for (let page = 0; page < query.pages; page += 1) {
            const payload = await this.api.query(ApiAddress.listEndpoint, parameters.with(ApiParameter.next, cursor));
            collector.add(payload.titles());
            next = payload.nextCursor();
            if (next === null) {
                break;
            }
            cursor = next;
        }
        return [collector.results(), next];
    }

    private async find(parameters: FormParameters, nothingFound: string): Promise<RawObject[]> {
        const payload = await this.api.query(ApiAddress.searchEndpoint, parameters);
        const titles = payload.titles();
        if (titles.length === 0) {
            throw new NoResults(nothingFound);
        }
        return titles;
    }

    private collector(onlyAnime: boolean): ResultCollector {
        const filter: TitleFilter = onlyAnime ? new AnimeOnly() : new AnyTitle();
        return new ResultCollector(filter, this.mapper);
    }
}

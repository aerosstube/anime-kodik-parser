import { composition, ParserServices } from './composition/CompositionRoot';
import { ApiDefaults } from './config/KodikService';
import { AnimeInfo, AnimeResult, IdType, Translation } from './types';

export class KodikParser {
    private readonly services: ParserServices;

    /** use_lxml остался в сигнатуре для совместимости и ни на что не влияет. */
    constructor(token: string | null = null, use_lxml: boolean = false) {
        this.services = composition.parser(token);
    }

    async apiRequest(
        endpoint: string,
        filters: Record<string, unknown> = {},
        parameters: Record<string, unknown> = {},
    ): Promise<Record<string, unknown>> {
        const payload = await this.authorized().queries.run(endpoint, filters, parameters);
        return payload.json();
    }

    async search(
        title: string,
        limit: number | null = ApiDefaults.limit,
        include_material_data: boolean = true,
        anime_status: string | null = null,
        strict: boolean = false,
        only_anime: boolean = false,
    ): Promise<AnimeResult[]> {
        return this.authorized().catalog.search({
            title,
            limit,
            includeMaterialData: include_material_data,
            animeStatus: anime_status,
            strict,
            onlyAnime: only_anime,
        });
    }

    async searchById(id: string | number, id_type: IdType, limit: number | null = ApiDefaults.limit): Promise<AnimeResult[]> {
        return this.authorized().catalog.searchById(id, id_type, limit);
    }

    async getList(
        limit_per_page: number = ApiDefaults.limit,
        pages_to_parse: number = 1,
        include_material_data: boolean = true,
        anime_status: string | null = null,
        only_anime: boolean = false,
        start_from: string | null = null,
    ): Promise<[AnimeResult[], string | null]> {
        return this.authorized().catalog.list({
            limitPerPage: limit_per_page,
            pages: pages_to_parse,
            includeMaterialData: include_material_data,
            animeStatus: anime_status,
            onlyAnime: only_anime,
            startFrom: start_from,
        });
    }

    async getInfo(id: string | number, id_type: IdType): Promise<AnimeInfo> {
        return this.authorized().player.info(id, id_type);
    }

    async translations(id: string | number, id_type: IdType): Promise<Translation[]> {
        return (await this.getInfo(id, id_type)).translations;
    }

    async seriesCount(id: string | number, id_type: IdType): Promise<number> {
        return (await this.getInfo(id, id_type)).series_count;
    }

    async getLink(
        id: string | number,
        id_type: IdType,
        seria_num: number,
        translation_id: string | number,
    ): Promise<[string, number]> {
        return this.authorized().player.link(id, id_type, seria_num, String(translation_id));
    }

    /** Токен проверяется до любых других действий, чтобы без него ничего не уходило в сеть. */
    private authorized(): ParserServices {
        this.services.credentials.token();
        return this.services;
    }
}

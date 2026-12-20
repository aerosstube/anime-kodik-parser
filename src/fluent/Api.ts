import { composition } from '../composition/CompositionRoot';
import { ApiAddress, ApiDefaults, ApiParameter } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { AnimeGenres, AnimeKind, OrderList, SortList, Types } from '../enums';
import { SearchResponse } from '../types';
import { Response } from './Response';

export class Api {
    static Order: typeof OrderList = OrderList;
    static Sort: typeof SortList = SortList;
    static AnimeKind: typeof AnimeKind = AnimeKind;
    static Types: typeof Types = Types;
    static AnimeGenres: typeof AnimeGenres = AnimeGenres;

    protected token: string | null;
    protected allow_warnings: boolean;
    protected args: Record<string, unknown>;
    protected endpoint: string | null;

    constructor(
        token: string | null = null,
        allow_warnings: boolean = false,
        _args: Record<string, unknown> = {},
        _endpoint: string | null = null,
    ) {
        this.token = token;
        this.allow_warnings = allow_warnings;
        this.args = { ..._args };
        this.endpoint = _endpoint;
    }

    title(value: string): this {
        return this.assign(ApiParameter.title, value);
    }

    limit(value: number = ApiDefaults.limit): this {
        return this.assign(ApiParameter.limit, value);
    }

    year(value: number): this {
        return this.assign(ApiParameter.year, value);
    }

    anime_kind(kind: string): this {
        return this.assign(ApiParameter.animeKind, kind);
    }

    genres(values: string[]): this {
        return this.assign(ApiParameter.genres, values.join(ApiDefaults.listSeparator));
    }

    anime_genres(values: string[]): this {
        return this.assign(ApiParameter.animeGenres, values.join(ApiDefaults.listSeparator));
    }

    shikimori_id(id: string): this {
        return this.assign(ApiParameter.shikimoriId, id);
    }

    kinopoisk_id(id: string): this {
        return this.assign(ApiParameter.kinopoiskId, id);
    }

    imdb_id(id: string): this {
        return this.assign(ApiParameter.imdbId, id);
    }

    async execute_async(return_json: boolean = false): Promise<SearchResponse> {
        const endpoint = this.endpoint ?? ApiAddress.defaultEndpoint;
        const payload = await composition.queries(this.token).run(endpoint, this.args);
        return return_json ? (payload.json() as unknown as SearchResponse) : Response.from(payload);
    }

    execute(): SearchResponse {
        throw new Error(Messages.syncExecute);
    }

    private assign(name: string, value: unknown): this {
        this.args[name] = value;
        return this;
    }
}

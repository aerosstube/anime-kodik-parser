import { ApiField } from '../config/KodikService';
import { RawObject } from '../core/RawObject';
import { Types } from '../enums';

export interface TitleFilter {
    accepts(title: RawObject): boolean;
}

export class AnyTitle implements TitleFilter {
    accepts(): boolean {
        return true;
    }
}

export class AnimeOnly implements TitleFilter {
    private static readonly animeTypes: ReadonlySet<unknown> = new Set([Types.ANIME, Types.ANIME_SERIAL]);

    accepts(title: RawObject): boolean {
        return AnimeOnly.animeTypes.has(title.value(ApiField.type));
    }
}

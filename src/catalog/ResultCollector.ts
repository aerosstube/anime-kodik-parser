import { ApiField } from '../config/KodikService';
import { RawObject } from '../core/RawObject';
import { AnimeResult } from '../types';
import { AnimeResultMapper } from './AnimeResultMapper';
import { TitleFilter } from './TitleFilter';

export class ResultCollector {
    private readonly filter: TitleFilter;
    private readonly mapper: AnimeResultMapper;
    private readonly seenTitles = new Set<unknown>();
    private readonly collected: AnimeResult[] = [];

    constructor(filter: TitleFilter, mapper: AnimeResultMapper) {
        this.filter = filter;
        this.mapper = mapper;
    }

    add(titles: readonly RawObject[]): this {
        for (const title of titles) {
            const name = title.value(ApiField.title);
            if (!this.filter.accepts(title) || this.seenTitles.has(name)) {
                continue;
            }
            this.seenTitles.add(name);
            this.collected.push(this.mapper.map(title));
        }
        return this;
    }

    results(): AnimeResult[] {
        return [...this.collected];
    }
}

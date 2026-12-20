import { ApiPayload } from '../api/ApiPayload';
import { AnimeResult, SearchResponse } from '../types';

/** Имя класса видно снаружи через constructor.name, поэтому оно совпадает с именем HTTP-ответа. */
export class Response implements SearchResponse {
    readonly total: number;
    readonly time: string;
    readonly results: AnimeResult[];

    private constructor(total: number, time: string, results: AnimeResult[]) {
        this.total = total;
        this.time = time;
        this.results = results;
    }

    static from(payload: ApiPayload): Response {
        // Результаты отдаются в том виде, в каком их прислал сервис.
        return new Response(payload.total(), payload.time(), [...payload.results()] as AnimeResult[]);
    }
}

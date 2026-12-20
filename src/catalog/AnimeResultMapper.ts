import { ApiField } from '../config/KodikService';
import { RawObject } from '../core/RawObject';
import { AnimeResult } from '../types';
import { CopiedField, NullableField, RemainderField, ResultField } from './ResultField';

export class AnimeResultMapper {
    private static readonly hidden: readonly string[] = ['id', 'translation', 'quality', 'created_at', 'updated_at'];

    private readonly fields: readonly ResultField[];

    private constructor(fields: readonly ResultField[]) {
        this.fields = fields;
    }

    /** Порядок полей в таблице задаёт порядок ключей результата. */
    static standard(): AnimeResultMapper {
        const before: ResultField[] = [
            new CopiedField(ApiField.title),
            new CopiedField('title_orig'),
            new NullableField('other_title'),
            new CopiedField(ApiField.type),
            new CopiedField('year'),
            new CopiedField('screenshots'),
            new NullableField('shikimori_id'),
            new NullableField('kinopoisk_id'),
            new NullableField('imdb_id'),
            new NullableField('worldart_link'),
        ];
        const after: ResultField[] = [new NullableField('material_data'), new CopiedField('link')];
        const claimed = new Set([...before, ...after].map((field) => field.name).concat(AnimeResultMapper.hidden));
        return new AnimeResultMapper([...before, new RemainderField('additional_data', claimed), ...after]);
    }

    map(title: RawObject): AnimeResult {
        const result: Record<string, unknown> = {};
        for (const field of this.fields) {
            result[field.name] = field.read(title);
        }
        // Значения сервиса уходят без изменений, поэтому соответствие типу AnimeResult здесь не проверяется.
        return result as unknown as AnimeResult;
    }
}

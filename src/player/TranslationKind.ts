import { TranslationLabels } from '../config/KodikService';
import { Translation } from '../types';

export class TranslationKind {
    private static readonly unknown = new TranslationKind(TranslationLabels.unknown.label, TranslationLabels.unknown.voiced);
    private static readonly byMarker: ReadonlyMap<string, TranslationKind> = new Map(
        [TranslationLabels.voice, TranslationLabels.subtitles].map((kind) => [
            kind.marker,
            new TranslationKind(kind.label, kind.voiced),
        ]),
    );

    private readonly label: string;
    private readonly voiced: boolean;

    private constructor(label: string, voiced: boolean) {
        this.label = label;
        this.voiced = voiced;
    }

    static of(marker: string | undefined): TranslationKind {
        return TranslationKind.byMarker.get(marker ?? '') ?? TranslationKind.unknown;
    }

    static placeholder(): Translation {
        return TranslationKind.unknown.describe(TranslationLabels.placeholderId, TranslationLabels.placeholderTitle);
    }

    describe(id: string, title: string): Translation {
        return { id, title, type: this.label, is_voice: this.voiced };
    }
}

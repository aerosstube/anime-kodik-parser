import { PlayerMarkup, PlayerPaths } from '../config/KodikService';

export class MediaLayout {
    static readonly serial = new MediaLayout(PlayerMarkup.serialTranslations, PlayerPaths.serialSegment);
    static readonly movie = new MediaLayout(PlayerMarkup.movieTranslations, PlayerPaths.movieSegment);
    static readonly all: readonly MediaLayout[] = [MediaLayout.serial, MediaLayout.movie];

    readonly translationOptions: string;
    readonly pathSegment: string;

    private constructor(translationOptions: string, pathSegment: string) {
        this.translationOptions = translationOptions;
        this.pathSegment = pathSegment;
    }

    /** Нулевой номер серии означает одиночное видео. */
    static forEpisode(episode: number): MediaLayout {
        return episode === 0 ? MediaLayout.movie : MediaLayout.serial;
    }
}

import { PlayerLookup, PlayerPaths } from '../config/KodikService';
import { MediaLayout } from './MediaLayout';

export interface MediaReference {
    readonly id: string;
    readonly hash: string;
}

export class PlayerAddress {
    private readonly page: string;
    private readonly origin: string;

    private constructor(page: string, origin: string) {
        this.page = page;
        this.origin = origin;
    }

    /** Сервис отдаёт ссылку без схемы: //host/serial/<id>/<hash>/720p. */
    static parse(link: string): PlayerAddress | null {
        if (!link.startsWith(PlayerLookup.linkPrefix)) {
            return null;
        }
        try {
            const page = PlayerLookup.linkScheme + link;
            return new PlayerAddress(page, new URL(page).origin);
        } catch {
            return null;
        }
    }

    pageUrl(): string {
        return this.page;
    }

    translationUrl(layout: MediaLayout, media: MediaReference, episode: number): string {
        const path = [layout.pathSegment, media.id, media.hash, PlayerPaths.quality].join('/');
        return `${this.origin}/${path}?${PlayerPaths.episodeQuery}&${PlayerPaths.episodeParameter}=${episode}`;
    }

    /** Адреса из страницы и скрипта разрешаются так же, как это сделал бы браузер на странице плеера. */
    resolve(reference: string): string {
        return new URL(reference, this.page).toString();
    }
}

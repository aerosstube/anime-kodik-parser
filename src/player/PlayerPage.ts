import { CheerioAPI, load } from 'cheerio';
import { PlayerMarkup, TranslationLabels } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { RawObject } from '../core/RawObject';
import { UnexpectedBehavior } from '../errors';
import { Translation } from '../types';
import { MediaLayout } from './MediaLayout';
import { MediaReference } from './PlayerAddress';
import { TranslationKind } from './TranslationKind';
import { UrlParams } from './UrlParams';
import { VideoIdentity } from './VideoIdentity';

type Selection = ReturnType<CheerioAPI>;

export class PlayerPage {
    private readonly html: string;
    private readonly dom: CheerioAPI;

    constructor(html: string) {
        this.html = html;
        this.dom = load(html);
    }

    translations(): Translation[] {
        for (const layout of MediaLayout.all) {
            const options = this.translationOptions(layout);
            if (options.length > 0) {
                return options.map((option) => this.describe(option));
            }
        }
        return [TranslationKind.placeholder()];
    }

    seriesCount(): number {
        return this.dom(PlayerMarkup.seriesOptions).length;
    }

    media(translationId: string, layout: MediaLayout): MediaReference | null {
        const option = this.translationOptions(layout).find(
            (candidate) => candidate.attr(PlayerMarkup.translationId) === translationId,
        );
        const id = option?.attr(PlayerMarkup.mediaId);
        const hash = option?.attr(PlayerMarkup.mediaHash);
        return id !== undefined && hash !== undefined ? { id, hash } : null;
    }

    urlParams(): UrlParams {
        const json = this.capture(PlayerMarkup.urlParams);
        const values = json === undefined ? null : RawObject.parse(json);
        if (values === null) {
            throw new UnexpectedBehavior(Messages.urlParamsMissing);
        }
        return new UrlParams(values);
    }

    video(): VideoIdentity {
        const type = this.capture(PlayerMarkup.videoType);
        const hash = this.capture(PlayerMarkup.videoHash);
        const id = this.capture(PlayerMarkup.videoId);
        if (type === undefined || hash === undefined || id === undefined) {
            throw new UnexpectedBehavior(Messages.videoInfoMissing);
        }
        return { type, hash, id };
    }

    scriptReference(): string {
        const reference = this.dom(PlayerMarkup.scripts)
            .toArray()
            .map((node) => this.dom(node).attr(PlayerMarkup.source) ?? '')
            .find((source) => source.includes(PlayerMarkup.playerScriptMarker));
        if (reference === undefined) {
            throw new UnexpectedBehavior(Messages.playerScriptMissing);
        }
        return reference;
    }

    private translationOptions(layout: MediaLayout): Selection[] {
        return this.dom(layout.translationOptions)
            .toArray()
            .map((node) => this.dom(node));
    }

    private describe(option: Selection): Translation {
        const kind = TranslationKind.of(option.attr(PlayerMarkup.translationType));
        const id = option.attr(PlayerMarkup.translationId) ?? TranslationLabels.placeholderId;
        return kind.describe(id, option.text().trim());
    }

    private capture(pattern: RegExp): string | undefined {
        return pattern.exec(this.html)?.[1];
    }
}

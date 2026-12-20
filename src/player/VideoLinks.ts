import { LinkData } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { RawObject } from '../core/RawObject';
import { UnexpectedBehavior } from '../errors';

export interface VideoSource {
    readonly quality: number;
    readonly source: string;
}

export class VideoLinks {
    private readonly sources: readonly VideoSource[];

    private constructor(sources: readonly VideoSource[]) {
        this.sources = sources;
    }

    static from(answer: unknown): VideoLinks {
        const links = RawObject.from(answer)?.child(LinkData.links) ?? null;
        const sources = links === null ? [] : VideoLinks.sourcesOf(links);
        if (sources.length === 0) {
            throw new UnexpectedBehavior(Messages.linksMissing);
        }
        return new VideoLinks(sources);
    }

    best(): VideoSource {
        return this.sources.reduce((best, candidate) => (candidate.quality > best.quality ? candidate : best));
    }

    private static sourcesOf(links: RawObject): VideoSource[] {
        const sources: VideoSource[] = [];
        for (const quality of links.keys().filter((key) => LinkData.quality.test(key))) {
            const source = links
                .list(quality)
                .map((entry) => RawObject.from(entry)?.text(LinkData.source) ?? null)
                .find((text): text is string => text !== null);
            if (source !== undefined) {
                sources.push({ quality: Number(quality), source });
            }
        }
        return sources;
    }
}

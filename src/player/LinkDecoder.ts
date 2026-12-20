import { LinkData } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { DecryptionFailure } from '../errors';
import { LinkEncoding, OpenLink, ShiftedBase64 } from './LinkEncoding';

export class LinkDecoder {
    private readonly encodings: readonly LinkEncoding[];

    constructor(encodings: readonly LinkEncoding[]) {
        this.encodings = encodings;
    }

    /** Сдвиг алфавита сервис со временем меняет, поэтому перебираются все варианты. */
    static standard(): LinkDecoder {
        const shifts = Array.from({ length: LinkData.alphabetSize }, (_, shift) => new ShiftedBase64(shift));
        return new LinkDecoder([new OpenLink(), ...shifts]);
    }

    /** Адрес каталога с видео: без схемы и без имени файла. */
    folder(source: string): string {
        for (const encoding of this.encodings) {
            const address = encoding.decode(source);
            if (address !== null) {
                const schemeless = address.slice(address.indexOf(LinkData.openMarker));
                return schemeless.slice(0, schemeless.lastIndexOf(LinkData.pathSeparator) + 1);
            }
        }
        throw new DecryptionFailure(Messages.decryptionFailed);
    }
}

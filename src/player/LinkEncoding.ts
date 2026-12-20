import { LinkData } from '../config/KodikService';

export interface LinkEncoding {
    /** Возвращает открытый адрес либо null, если источник закодирован иначе. */
    decode(source: string): string | null;
}

export class OpenLink implements LinkEncoding {
    decode(source: string): string | null {
        return source.includes(LinkData.openMarker) ? source : null;
    }
}

export class ShiftedBase64 implements LinkEncoding {
    private readonly shift: number;

    constructor(shift: number) {
        this.shift = shift;
    }

    decode(source: string): string | null {
        if (!LinkData.encoded.test(source)) {
            return null;
        }
        const address = Buffer.from(this.rotate(source), 'base64').toString('latin1');
        return LinkData.readable.test(address) && address.includes(LinkData.openMarker) ? address : null;
    }

    private rotate(text: string): string {
        return text.replace(/[a-zA-Z]/g, (letter) => {
            const base = letter <= 'Z' ? 65 : 97;
            return String.fromCharCode(((letter.charCodeAt(0) - base + this.shift) % LinkData.alphabetSize) + base);
        });
    }
}

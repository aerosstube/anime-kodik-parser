import { Messages } from '../config/Messages';
import { FormParameters } from '../core/FormParameters';
import { ServiceChannel } from '../core/ServiceChannel';
import { PlayerPage } from './PlayerPage';
import { PlayerScript } from './PlayerScript';
import { VideoLinks } from './VideoLinks';

export class PlayerSite {
    private readonly channel: ServiceChannel;

    constructor(channel: ServiceChannel) {
        this.channel = channel;
    }

    async mainPage(url: string): Promise<PlayerPage> {
        return new PlayerPage((await this.channel.get(url, () => Messages.playerPageFailed)).text());
    }

    async translationPage(url: string): Promise<PlayerPage> {
        return new PlayerPage((await this.channel.get(url, () => Messages.translationPageFailed)).text());
    }

    async script(url: string): Promise<PlayerScript> {
        return new PlayerScript((await this.channel.get(url, () => Messages.playerScriptFailed)).text());
    }

    async links(url: string, form: FormParameters): Promise<VideoLinks> {
        return VideoLinks.from((await this.channel.submit(url, form, () => Messages.linksFailed)).value());
    }
}

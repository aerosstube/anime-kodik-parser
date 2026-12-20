import { LinkForm } from '../config/KodikService';
import { FormParameters } from '../core/FormParameters';
import { UrlParams } from './UrlParams';
import { VideoIdentity } from './VideoIdentity';

export class LinksQuery {
    private readonly video: VideoIdentity;
    private readonly signature: UrlParams;

    constructor(video: VideoIdentity, signature: UrlParams) {
        this.video = video;
        this.signature = signature;
    }

    form(): FormParameters {
        const identity = FormParameters.empty()
            .with(LinkForm.hash, this.video.hash)
            .with(LinkForm.id, this.video.id)
            .with(LinkForm.type, this.video.type);
        return LinkForm.signatureFields
            .reduce((form, name) => form.with(name, this.signature.field(name)), identity)
            .withAll(LinkForm.fixedFields);
    }
}

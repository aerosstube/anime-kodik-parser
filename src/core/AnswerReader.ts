import { ApiField } from '../config/KodikService';
import { Messages } from '../config/Messages';
import { ServiceError, TokenError, UnexpectedBehavior } from '../errors';
import { ReplyBody } from '../http/ReplyBody';
import { RawObject } from './RawObject';

export class AnswerReader {
    read(body: ReplyBody): RawObject {
        const answer = RawObject.from(body.value());
        if (answer === null) {
            throw new UnexpectedBehavior(Messages.unexpectedAnswer);
        }
        if (answer.has(ApiField.error)) {
            const reason = String(answer.value(ApiField.error));
            throw reason === Messages.tokenRejected ? new TokenError(reason) : new ServiceError(reason);
        }
        return answer;
    }
}

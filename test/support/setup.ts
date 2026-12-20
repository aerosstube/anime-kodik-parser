import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach } from 'node:test';
import { FakeKodik } from './fake-kodik';

/**
 * Подставной Kodik на время тестов файла. После каждого теста проверяет,
 * что библиотека не отправила запрос, на который тест не задал ответ.
 */
export function useFakeKodik(): FakeKodik {
    const kodik = new FakeKodik();
    before(() => kodik.start());
    after(() => kodik.stop());
    beforeEach(() => kodik.reset());
    afterEach(() => {
        const unexpected = kodik.unanswered.map((request) => `${request.method} ${request.host}${request.path}`);
        assert.deepEqual(unexpected, [], 'библиотека отправила запрос, которого тест не ждал');
    });
    return kodik;
}

type ErrorClass = new (message: string) => Error;

/** Проверка для assert.rejects: ошибка нужного класса с точным текстом. */
export function isError(expected: ErrorClass, message: string): (error: unknown) => true {
    return (error) => {
        assert.ok(error instanceof expected, `ожидался ${expected.name}, получено ${describe(error)}`);
        assert.equal(error.message, message);
        return true;
    };
}

/** Дожидается ошибки и возвращает её, чтобы проверить подробности. */
export async function failureOf(action: () => Promise<unknown>): Promise<Error & { cause?: unknown }> {
    let outcome: unknown;
    try {
        outcome = await action();
    } catch (error) {
        assert.ok(error instanceof Error, `брошено не Error: ${describe(error)}`);
        return error;
    }
    return assert.fail(`ожидалась ошибка, а вызов вернул ${JSON.stringify(outcome)}`);
}

export interface HttpCause {
    /** Причина - ошибка HTTP-клиента axios. */
    readonly axios: boolean;
    /** Статус ответа, если сервис ответил. */
    readonly status: number | undefined;
    readonly code: string | undefined;
}

/** Сведения об ошибке HTTP-клиента, которая лежит в cause. */
export function httpCause(error: { cause?: unknown }): HttpCause {
    const cause = error.cause as { isAxiosError?: boolean; code?: string; response?: { status?: number } } | undefined;
    return { axios: cause?.isAxiosError === true, status: cause?.response?.status, code: cause?.code };
}

/** Тело ответа сервиса из ошибки HTTP-клиента: разобранный JSON или текст. */
export function responseBody(error: { cause?: unknown }): unknown {
    return (error.cause as { response?: { data?: unknown } } | undefined)?.response?.data;
}

function describe(value: unknown): string {
    return value instanceof Error ? `${value.constructor.name}: ${value.message}` : String(value);
}

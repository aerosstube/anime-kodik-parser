export const Messages = {
    tokenMissing: 'Токен Kodik не передан. Публичный токен больше не поддерживается, передайте свой токен',
    // Этим же текстом сервис сообщает о неверном токене в поле error.
    tokenRejected: 'Отсутствует или неверный токен',
    unknownEndpoint: (known: readonly string[], received: string): string =>
        `Неизвестный эндпоинт. Ожидался один из: ${known.join(', ')}. Получен: "${received}"`,
    apiFailed: (status: number | null): string =>
        `Ошибка при запросе к kodik api. Код: "${status ?? 'нет ответа'}"`,
    emptyAnswer: 'Сервер вернул ответ с пустым списком результатов.',
    unexpectedAnswer: 'Сервис вернул ответ в неожиданном формате',

    nothingFoundByTitle: (title: string): string => `По запросу "${title}" ничего не найдено`,
    nothingFoundById: (idType: string, id: string | number): string =>
        `По id ${idType} "${id}" ничего не найдено`,
    unsupportedSearchId: (known: readonly string[], received: string): string =>
        `Поддерживаются только id: ${known.join(', ')}. Получено: ${received}`,

    unknownIdType: (received: string): string => `Неизвестный тип id: ${received}`,
    playerLookupFailed: 'Ошибка при получении ссылки на данные',
    noPlayerData: (idType: string, id: string | number): string => `Нет данных по ${idType} id "${id}"`,
    playerPageFailed: 'Ошибка при получении страницы данных',
    translationPageFailed: 'Ошибка при получении страницы серии',
    urlParamsMissing: 'urlParams не найден на странице',
    videoInfoMissing: 'Не удалось извлечь video type/hash/id из скрипта',
    playerScriptMissing: 'Скрипт плеера не найден на странице',
    playerScriptFailed: 'Ошибка при получении post link',
    linksCallMissing: '$.ajax не найден в скрипте',
    linksFailed: 'Ошибка при получении ссылки на видео',
    linksMissing: 'Ответ не содержит ссылки на видео в ожидаемом формате',
    decryptionFailed: 'Не удалось расшифровать ссылку',

    syncExecute: 'Синхронный execute не поддерживается. Используйте execute_async',
} as const;
